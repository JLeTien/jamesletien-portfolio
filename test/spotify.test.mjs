import { test, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { start as startRedis, db, clear } from './fake-redis.mjs'
import { start as startSpotify, spotify, setRecent } from './fake-spotify.mjs'
import { lives } from './next-cache.mjs'

// Reading Spotify and falling back (app/data/getSpotify.js), against stand-ins for Spotify and Redis.
let s
before(async () => {
    const api = await startSpotify()
    Object.assign(process.env, {
        REDIS_URL: await startRedis(), SPOTIFY_API_URL: `${api}/v1`, SPOTIFY_ACCOUNTS_URL: api,
        SPOTIFY_CLIENT_ID: 'id', SPOTIFY_CLIENT_SECRET: 'secret', SPOTIFY_REFRESH_TOKEN: 'token',
    })
    s = await import('../app/data/getSpotify.js')
})
beforeEach(() => {
    clear()
    Object.assign(spotify, { mode: 'ok', token: 'ok', hits: [], liked: [] })
    setRecent(['a', 'b'])
})
const saved = (name) => db.str.get(`listening:spotify:${name}`) && JSON.parse(db.str.get(`listening:spotify:${name}`).v)
const age = (name, ms) => { const copy = saved(name); copy.at = Date.now() - ms; db.str.set(`listening:spotify:${name}`, { v: JSON.stringify(copy), until: 0 }) }
const hour = 3600e3
// lets go of the one-minute hold a server takes to read something, as if a minute had passed
const unlock = () => { for (const k of [...db.str.keys()]) if (k.includes(':reading:')) db.str.delete(k) }

// first, while no sign-in is kept in memory yet
test('the sign-in is refused: empty, never an error', async () => {
    spotify.token = 'bad'
    const liked = await s.getLiked()
    assert.equal(liked.total, 0)
    assert.deepEqual(await s.getRecentlyPlayed(), [])
})

test('reads, saves and keeps plays, and says when they were read', async () => {
    assert.equal((await s.getRecentlyPlayed()).length, 2)
    assert.equal(db.zset.get('listening:plays').size, 2)
    assert.ok(Date.now() - (await s.getRecentAt()) < 5000)
    await s.getTop()
    assert.equal(lives.at(-1), 'minutes')
    assert.ok(saved('top'))
})

test('a saved copy is shown, not read again, while it is fresh', async () => {
    await s.getTop()
    spotify.hits = []
    await s.getTop()
    assert.equal(spotify.hits.length, 0)
})

test('Spotify down: the saved copy is shown', async () => {
    await s.getTop()
    age('top', 4 * hour)
    unlock()
    spotify.mode = 'down'
    spotify.hits = []
    assert.equal((await s.getTop()).tracks.short_term.length, 1)
    assert.ok(spotify.hits.length > 0, 'Spotify was asked, and failed')
})

test('Spotify not answering: given up on after 10 seconds, the saved copy shown', async () => {
    await s.getTop()
    age('top', 4 * hour)
    unlock()
    spotify.mode = 'hang'
    const start = Date.now()
    assert.equal((await s.getTop()).tracks.short_term.length, 1)
    assert.ok(Date.now() - start > 9000 && Date.now() - start < 11500, `took ${Date.now() - start} ms`)
})


test('nothing playing can be read: null, and not asked again for 20 seconds', async () => {
    spotify.mode = 'down'
    assert.equal(await s.getNowPlaying(), null)
    await s.getNowPlaying()
    assert.equal(spotify.hits.filter((path) => path.includes('currently')).length, 1)
})


test('the record job saves only what is older than asked', async () => {
    assert.deepEqual(await s.refreshOld(['top', 'liked'], 12 * hour), ['top', 'liked'])
    assert.deepEqual(await s.refreshOld(['top', 'liked'], 12 * hour), [])
    age('top', 13 * hour)
    unlock()
    assert.deepEqual(await s.refreshOld(['top', 'liked'], 12 * hour), ['top'])
})

// Liked Songs: 120 songs, liked a day apart, the newest yesterday
const likes = (n, from = Date.now() - 86400e3) => Array.from({ length: n }, (_, i) => ({ id: `l${i}`, added: new Date(from - i * 86400e3).toISOString() }))
const read = () => s.refresh('liked')

test('liked songs: read whole the first time, then only the ones liked since', async () => {
    spotify.liked = likes(120)
    const first = (await read()).data
    assert.equal(first.total, 120)
    assert.equal(first.months.reduce((sum, m) => sum + m.n, 0), 120)
    assert.equal(spotify.hits.filter((path) => path === '/v1/me/tracks').length, 3, 'all three pages')

    spotify.hits = []
    spotify.liked = [{ id: 'new', added: new Date().toISOString() }, ...spotify.liked]
    const next = (await read()).data
    assert.equal(spotify.hits.filter((path) => path === '/v1/me/tracks').length, 1, 'one page')
    assert.equal(next.total, 121)
    assert.equal(next.months.reduce((sum, m) => sum + m.n, 0), 121)
    assert.equal(next.recent[0].name, 'Song new')
    assert.equal(next.recent.length, 50)
})

test('liked songs: read whole again when one was unliked, or a week on', async () => {
    spotify.liked = likes(120)
    await read()
    spotify.liked = [{ id: 'new', added: new Date().toISOString() }, ...spotify.liked.slice(0, 60), ...spotify.liked.slice(61)]
    spotify.hits = []
    const after = (await read()).data
    assert.ok(spotify.hits.filter((path) => path === '/v1/me/tracks').length >= 3, 'read whole')
    assert.equal(after.months.reduce((sum, m) => sum + m.n, 0), 120)

    const copy = saved('liked')
    copy.data.full = Date.now() - 8 * 86400e3
    db.str.set('listening:spotify:liked', { v: JSON.stringify(copy), until: 0 })
    spotify.hits = []
    await read()
    assert.ok(spotify.hits.filter((path) => path === '/v1/me/tracks').length >= 3, 'read whole after a week')
})

// last, as the wait Spotify asks for is kept in memory too
test('Spotify asks to wait: nothing asked until then, stand-ins from the plays kept, artists with photos', async () => {
    await s.getRecentlyPlayed()
    await s.getTop()  // keeps the artists' photos
    db.str.delete('listening:spotify:recent')
    db.str.delete('listening:spotify:top')
    spotify.mode = 'limit'
    unlock()
    await s.getRecentlyPlayed()
    assert.ok(Number(db.str.get('listening:spotify:blocked').v) > Date.now() + 0.9 * hour)
    unlock()
    spotify.hits = []
    const recent = await s.getRecentlyPlayed()
    const top = await s.getTop()
    assert.equal(spotify.hits.length, 0, 'not asked while blocked')
    assert.deepEqual(recent.map((song) => song.name), ['Song a', 'Song b'])
    assert.equal(top.artists.short_term[0].image, 'https://i.scdn.co/image/artistX')
    assert.ok(await s.spotifyBlockedUntil())
    assert.deepEqual(await s.refreshOld(['top'], 0), [], 'the record job asks nothing either')
})
