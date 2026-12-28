import net from 'net'

// A small Redis stand-in for the tests, speaking Redis's own protocol (RESP2) with the commands the site uses,
// MULTI/EXEC included. `db` is what it holds; `control` can fail the next transaction or slow every answer.
export const db = { str: new Map(), hash: new Map(), zset: new Map(), list: new Map() }
export const control = { failNextExec: false, delay: 0, log: [] }
export const clear = () => Object.values(db).forEach((map) => map.clear())

const enc = (v) => v === null || v === undefined ? '$-1\r\n'
    : typeof v === 'number' ? `:${v}\r\n`
    : v instanceof Error ? `-ERR ${v.message}\r\n`
    : v?.status ? `+${v.status}\r\n`
    : Array.isArray(v) ? `*${v.length}\r\n` + v.map(enc).join('')
    : `$${Buffer.byteLength(String(v))}\r\n${v}\r\n`
const OK = { status: 'OK' }
const alive = (k) => { const e = db.str.get(k); if (e && e.until && Date.now() > e.until) { db.str.delete(k); return undefined } return e }
const bound = (s) => s === '+inf' ? Infinity : s === '-inf' ? -Infinity : s.startsWith('(') ? { x: Number(s.slice(1)) } : Number(s)
const within = (score, min, max) => (typeof min === 'object' ? score > min.x : score >= min) && (typeof max === 'object' ? score < max.x : score <= max)
const sorted = (k) => [...(db.zset.get(k) ?? new Map())].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))

function exec([cmd, ...a]) {
    cmd = cmd.toUpperCase()
    switch (cmd) {
        case 'PING': case 'SELECT': case 'CLIENT': case 'AUTH': return OK
        case 'HELLO': return new Error('unknown command')
        case 'GET': return alive(a[0])?.v ?? null
        case 'SET': {
            const nx = a.includes('NX'), px = a.indexOf('PX'), ex = a.indexOf('EX')
            if (nx && alive(a[0])) return null
            const until = px > -1 ? Date.now() + Number(a[px + 1]) : ex > -1 ? Date.now() + Number(a[ex + 1]) * 1000 : 0
            db.str.set(a[0], { v: a[1], until }); return OK
        }
        case 'DEL': { let n = 0; for (const k of a) for (const m of Object.values(db)) if (m.delete(k)) n++; return n }
        case 'HSET': { const h = db.hash.get(a[0]) ?? new Map(); let n = 0; for (let i = 1; i < a.length; i += 2) { if (!h.has(a[i])) n++; h.set(a[i], a[i + 1]) } db.hash.set(a[0], h); return n }
        case 'HINCRBY': { const h = db.hash.get(a[0]) ?? new Map(); const v = (Number(h.get(a[1])) || 0) + Number(a[2]); h.set(a[1], String(v)); db.hash.set(a[0], h); return v }
        case 'HGETALL': return [...(db.hash.get(a[0]) ?? new Map())].flat()
        case 'HMGET': return a.slice(1).map((f) => db.hash.get(a[0])?.get(f) ?? null)
        case 'ZADD': { const z = db.zset.get(a[0]) ?? new Map(); let args = a.slice(1); const nx = args[0] === 'NX'; if (nx) args = args.slice(1); let n = 0; for (let i = 0; i < args.length; i += 2) { if (z.has(args[i + 1])) { if (!nx) z.set(args[i + 1], Number(args[i])) } else { z.set(args[i + 1], Number(args[i])); n++ } } db.zset.set(a[0], z); return n }
        case 'ZSCORE': { const s = db.zset.get(a[0])?.get(a[1]); return s === undefined ? null : String(s) }
        case 'ZCARD': return db.zset.get(a[0])?.size ?? 0
        case 'ZRANGE': { const all = sorted(a[0]); const end = Number(a[2]) < 0 ? all.length + Number(a[2]) : Number(a[2]); return all.slice(Number(a[1]), end + 1).map(([m]) => m) }
        case 'ZRANGEBYSCORE': case 'ZREVRANGEBYSCORE': {
            const rev = cmd === 'ZREVRANGEBYSCORE'
            const [hi, lo] = rev ? [a[1], a[2]] : [a[2], a[1]]
            let out = sorted(a[0]).filter(([, s]) => within(s, bound(lo), bound(hi)))
            if (rev) out.reverse()
            const li = a.indexOf('LIMIT'); if (li > -1) out = out.slice(Number(a[li + 1]), Number(a[li + 1]) + Number(a[li + 2]))
            return out.map(([m]) => m)
        }
        case 'RPUSH': { const l = db.list.get(a[0]) ?? []; l.push(...a.slice(1)); db.list.set(a[0], l); return l.length }
        case 'LRANGE': { const l = db.list.get(a[0]) ?? []; const end = Number(a[2]) < 0 ? l.length + Number(a[2]) : Number(a[2]); return l.slice(Number(a[1]), end + 1) }
        case 'LLEN': return (db.list.get(a[0]) ?? []).length
        default: return new Error(`fake does not know ${cmd}`)
    }
}

// Starts it on a free port; resolves with the address to give REDIS_URL.
export function start() {
    const server = net.createServer((sock) => {
        let buf = Buffer.alloc(0), queue = null
        sock.on('error', () => {})
        sock.on('data', async (d) => {
            buf = Buffer.concat([buf, d])
            for (;;) {
                // parse one array of bulk strings
                const text = buf.toString('latin1')
                if (!text.startsWith('*')) break
                let pos = text.indexOf('\r\n'); if (pos < 0) break
                const n = Number(text.slice(1, pos)); let i = pos + 2; const args = []; let ok = true
                for (let k = 0; k < n; k++) {
                    const e = text.indexOf('\r\n', i); if (e < 0) { ok = false; break }
                    const len = Number(text.slice(i + 1, e)); const s = e + 2
                    if (buf.length < s + len + 2) { ok = false; break }
                    args.push(buf.subarray(s, s + len).toString('utf8')); i = s + len + 2
                }
                if (!ok) break
                buf = buf.subarray(i)
                control.log.push(args[0].toUpperCase())
                if (control.delay) await new Promise((r) => setTimeout(r, control.delay))
                const cmd = args[0].toUpperCase()
                if (cmd === 'MULTI') { queue = []; sock.write(enc(OK)); continue }
                if (cmd === 'EXEC') {
                    const q = queue; queue = null
                    if (control.failNextExec) { control.failNextExec = false; sock.write(enc(new Error('EXECABORT injected'))); continue }
                    sock.write(enc(q.map(exec))); continue
                }
                if (cmd === 'DISCARD') { queue = null; sock.write(enc(OK)); continue }
                if (queue) { queue.push(args); sock.write(enc({ status: 'QUEUED' })); continue }
                sock.write(enc(exec(args)))
            }
        })
    })
    return new Promise((done) => server.listen(0, () => done(`redis://localhost:${server.address().port}`)))
}
