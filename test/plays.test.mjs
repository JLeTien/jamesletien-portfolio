import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { start, db, control, clear } from './fake-redis.mjs'

// Keeping every play (app/data/plays.js), against a stand-in Redis.
let plays
before(async () => {
    process.env.REDIS_URL = await start()
    plays = await import('../app/data/plays.js')
})

const hash = (name) => Object.fromEntries([...(db.hash.get(`listening:${name}`) ?? [])].filter(([, v]) => v !== '0').sort())
const id = (c) => c.repeat(22)
// a play that ended at `end`, as getRecentlyPlayed gives it
const song = (end, c, length, extra = {}) => {
    const played = new Date(end).toISOString()
    return { played, id: `${id(c)}-${played}`, name: `Song ${c}`, artists: [{ id: id('X'), name: 'Artist' }], albumId: id('Z'), album: 'Album', image: null, duration: length, from: 'playlist', fromUri: 'spotify:playlist:p1', ...extra }
}
const T = Date.parse('2026-12-28T02:00:00Z')  // noon in Brisbane
const min = 60e3
// a first (200 s, counted whole); b ended 3 min after (190 s long, counts 180 s); c skipped after 40 s;
// d after a two hour break (150 s, counted whole): 570 s in all
const four = [song(T, 'a', 200e3), song(T + 3 * min, 'b', 190e3), song(T + 3 * min + 40e3, 'c', 200e3), song(T + 2 * 3600e3, 'd', 150e3)]

test('each play counts from the end of the one before, at most its length', async () => {
    clear()
    assert.equal(await plays.keepPlays(four), 4)
    assert.deepEqual(hash('total'), { ms: '570000', n: '4' })
    assert.equal(hash('song:ms')[id('b')], '180000')
    assert.equal(hash('song:ms')[id('c')], '40000')
    assert.equal(hash('day:n')['2026-12-28'], '4', 'by day, in Brisbane time')
    assert.equal(hash('hour:n')['12'], '3')
    assert.equal(db.str.get('listening:since').v, four[0].played)
})

test('a play is never counted twice', async () => {
    clear()
    await plays.keepPlays(four)
    assert.equal(await plays.keepPlays(four), 0)
    assert.deepEqual(hash('total'), { ms: '570000', n: '4' })
})

test('plays arriving late and out of order end up counted as a recount would', async () => {
    clear()
    await plays.keepPlays([four[1], four[0]])
    await plays.keepPlays([four[3]])
    await plays.keepPlays([four[2]])
    await plays.keepPlays([song(T + 1 * min, 'f', 100e3)])  // between a and b: f counts 60 s, b now 120 s
    assert.equal(hash('song:ms')[id('f')], '60000')
    assert.equal(hash('song:ms')[id('b')], '120000')
    const names = ['total', 'day:n', 'day:ms', 'hour:n', 'song:n', 'song:ms', 'artist:n', 'artist:ms', 'album:n', 'album:ms', 'from:n', 'list:n']
    const counted = names.map(hash)
    db.str.set('listening:version', { v: '1', until: 0 })  // makes the next keep recount every play
    await plays.keepPlays([four[0]])
    assert.deepEqual(names.map(hash), counted)
})

test('counts kept the first way are recounted, and the old keys cleared', async () => {
    clear()
    await plays.keepPlays(four)
    db.str.set('listening:version', { v: '1', until: 0 })
    db.hash.set('listening:total', new Map([['n', '4'], ['ms', '999']]))
    db.str.set('listening:last', { v: '{}', until: 0 })
    await plays.keepPlays(four)
    assert.deepEqual(hash('total'), { ms: '570000', n: '4' })
    assert.equal(db.str.has('listening:last'), false)
    assert.equal(db.str.get('listening:version').v, '2')
})

test('two servers keeping at once count each play once', async () => {
    clear()
    const kept = await Promise.all([plays.keepPlays(four), plays.keepPlays(four)])
    assert.deepEqual(kept.sort(), [0, 4])
    assert.equal(hash('total').n, '4')
    assert.equal(db.str.has('listening:keeping'), false, 'lets go of its hold')
})

test('a transaction that fails leaves nothing half counted, and the next try keeps it all', async () => {
    clear()
    control.failNextExec = true
    await assert.rejects(plays.keepPlays(four))
    assert.equal(db.zset.get('listening:plays')?.size ?? 0, 0)
    assert.deepEqual(hash('total'), {})
    assert.equal(db.str.has('listening:keeping'), false)
    assert.equal(await plays.keepPlays(four), 4)
})

test('50 new plays with nothing between them and the last kept are noted as a possible gap', async () => {
    clear()
    await plays.keepPlays(four)
    const fifty = Array.from({ length: 50 }, (_, i) => song(T + 5 * 3600e3 + i * 200e3, String.fromCharCode(65 + (i % 26)), 190e3))
    await plays.keepPlays(fifty)
    await plays.keepPlays(fifty)
    const gaps = db.list.get('listening:gaps') ?? []
    assert.equal(gaps.length, 1)
    assert.equal(JSON.parse(gaps[0]).after, four[3].played)
})

test('a local file keeps its whole id, and an artist with no id goes by name', async () => {
    clear()
    const played = new Date(T).toISOString()
    await plays.keepPlays([{ played, id: `spotify:local:Me:Demo:My-Song:200-${played}`, name: 'My-Song', artists: [{ id: null, name: 'Me' }], albumId: null, album: 'Demo', image: null, duration: 200e3, from: null, fromUri: null }])
    assert.deepEqual(Object.keys(hash('song:n')), ['spotify:local:Me:Demo:My-Song:200'])
    assert.equal(hash('artist:n').Me, '1')
    assert.equal(hash('from:n').other, '1')
})

test('the history for the page, the totals and the export', async () => {
    clear()
    await plays.keepPlays(four)
    const history = await plays.getPlayHistory()
    assert.equal(history.days['2026-12-28'].n, 4)
    assert.equal(history.days['2026-12-28'].ms, 570e3)
    assert.equal(history.hours.length, 24)
    assert.equal(history.hours[12], 3)
    assert.deepEqual(await plays.keptTotals(), { plays: 4, songs: 4, ms: 570e3, gaps: 0 })
    const out = await plays.exportPlays({ withPlays: true })
    assert.equal(out.total.ms, 570e3)
    assert.equal(out.artists[0].name, 'Artist')
    assert.equal(out.everyPlay.length, 4)
    assert.equal(out.everyPlay[0].t, four[0].played)
})

test('stand-ins from the plays kept: recent newest first, top songs by range, artists with their photos', async () => {
    clear()
    const now = Date.now()
    const recent = [song(now - 2 * 86400e3, 'a', 200e3), song(now - 2 * 86400e3 + 300e3, 'a', 200e3), song(now - 100 * 86400e3, 'c', 200e3), song(now - 60e3, 'b', 200e3)]
    await plays.keepPlays(recent)
    await plays.keepArtistImages([{ id: id('X'), image: 'https://i.scdn.co/image/x' }])
    const kept = await plays.keptRecent()
    assert.deepEqual(kept.map((s) => s.name), ['Song b', 'Song a', 'Song a', 'Song c'])
    assert.equal(kept[0].link, `https://open.spotify.com/track/${id('b')}`)
    const top = await plays.keptTop()
    assert.deepEqual(top.tracks.short_term.map((s) => s.name), ['Song a', 'Song b'])
    assert.deepEqual(top.tracks.medium_term.map((s) => s.name), ['Song a', 'Song b', 'Song c'])
    assert.equal(top.artists.short_term[0].image, 'https://i.scdn.co/image/x')
})

test('albums for the wheel: most played first, with covers, times and links', async () => {
    clear()
    const album = (c) => ({ albumId: id(c), album: `Album ${c}`, image: `https://i.scdn.co/image/${c}` })
    await plays.keepPlays([
        song(T, 'a', 200e3, album('P')), song(T + 3 * min, 'b', 190e3, album('Q')), song(T + 6 * min, 'c', 200e3, album('Q')),
        song(T + 9 * min, 'd', 200e3, { albumId: id('R'), album: 'No cover', image: null }),
    ])
    const albums = await plays.getKeptAlbums()
    assert.deepEqual(albums.map((a) => [a.name, a.n]), [['Album Q', 2], ['Album P', 1]])
    assert.equal(albums[0].ms, 180e3 + 180e3)
    assert.equal(albums[0].link, `https://open.spotify.com/album/${id('Q')}`)
    assert.equal(albums[0].artist, 'Artist')
})

// last, as it leaves the database counted as down for half a minute
test('a slow database is given up on after 5 seconds, then left alone for a while', async () => {
    control.delay = 6000
    const start = Date.now()
    await assert.rejects(plays.keptTotals(), /took too long/)
    assert.ok(Date.now() - start < 5600)
    control.delay = 0
    await assert.rejects(plays.keptTotals(), /down just now/)
})
