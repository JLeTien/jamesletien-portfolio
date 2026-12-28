import http from 'node:http'

// A Spotify stand-in for the tests, so they never ask the real one (which blocks the app for a day when asked too
// often). `spotify.mode` is how it answers: 'ok', 'down' (503), 'hang' (never), 'limit' (429, wait an hour), or
// 'notop' (top lists down, the rest fine); `spotify.token` 'ok' or 'bad' (the sign-in is refused). `spotify.hits`
// lists every path asked for. `spotify.liked` is Liked Songs, newest first, as [{ id, added }].
export const spotify = { mode: 'ok', token: 'ok', hits: [], liked: [] }

const id = (name) => name.padEnd(22, 'x').slice(0, 22)
export const track = (name, artist = 'X') => ({
    id: id(name), uri: `spotify:track:${id(name)}`, name: `Song ${name}`,
    artists: [{ id: id(`a${artist}`), name: `Artist ${artist}`, external_urls: {} }],
    album: { id: id(`b${name}`), name: `Album ${name}`, images: [{ url: `https://i.scdn.co/image/${name}`, width: 640 }], artists: [], release_date: '2024-01-01', external_urls: {} },
    duration_ms: 200000, external_urls: { spotify: `https://open.spotify.com/track/${id(name)}` },
})
// plays ending 5 minutes apart, the newest a minute ago
export const recentPlays = (names) => names.map((name, i) => ({ track: track(name), played_at: new Date(Date.now() - 60e3 - i * 300e3).toISOString(), context: null }))
let recent = recentPlays(['a', 'b'])
export const setRecent = (names) => { recent = recentPlays(names) }
// my playlists: one public, one private, and someone else's public one I follow
const playlist = (name, owner, open) => ({ id: id(name), name, public: open, collaborative: false, description: '', images: [], external_urls: {},
    owner: { id: owner, display_name: owner }, items: { total: 1 } })
const playlists = [playlist('Mine', 'me', true), playlist('Hidden', 'me', false), playlist('Theirs', 'someone', true)]

export function start() {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x')
        spotify.hits.push(url.pathname)
        const send = (status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(body === undefined ? '' : JSON.stringify(body)) }
        if (url.pathname === '/api/token') return spotify.token === 'ok' ? send(200, { access_token: 'fake', expires_in: 3600 }) : send(400, { error: 'invalid_grant' })
        if (spotify.mode === 'hang') return
        if (spotify.mode === 'down') return send(503, { error: 'down' })
        if (spotify.mode === 'limit') return send(429, { error: 'too many' }, { 'retry-after': '3600' })
        const path = url.pathname.replace('/v1', '')
        if (path === '/me/player/recently-played') return send(200, { items: recent })
        if (path === '/me/player/currently-playing') return send(204)
        if (path.startsWith('/me/top/')) {
            if (spotify.mode === 'notop') return send(503, { error: 'down' })
            return send(200, { items: path.endsWith('tracks') ? [track('a')] : [{ id: id('aX'), name: 'Artist X', images: [{ url: 'https://i.scdn.co/image/artistX', width: 640 }], external_urls: {} }] })
        }
        if (path === '/me') return send(200, { id: 'me', external_urls: { spotify: 'https://open.spotify.com/user/me' } })
        if (path === '/me/playlists') return send(200, { items: playlists })
        if (/^\/playlists\/\w+\/items$/.test(path)) return send(200, { items: [{ item: track('p') }], next: null })
        if (path === '/me/tracks') {
            const offset = Number(url.searchParams.get('offset') ?? 0)
            const items = spotify.liked.slice(offset, offset + 50).map(({ id: name, added }) => ({ track: track(name), added_at: added }))
            return send(200, { total: spotify.liked.length, items, next: offset + 50 < spotify.liked.length ? 'more' : null })
        }
        send(404, { error: path })
    })
    return new Promise((done) => server.listen(0, () => done(`http://localhost:${server.address().port}`)))
}
