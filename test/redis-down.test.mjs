import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { start as startSpotify } from './fake-spotify.mjs'
import { lives } from './next-cache.mjs'

// When Redis can't be reached at all, the page still gets what Spotify says, quickly, and keeps it for hours so
// Spotify isn't asked for everything every minute.
let s
before(async () => {
    const api = await startSpotify()
    Object.assign(process.env, {
        REDIS_URL: 'redis://localhost:1', SPOTIFY_API_URL: `${api}/v1`, SPOTIFY_ACCOUNTS_URL: api,
        SPOTIFY_CLIENT_ID: 'id', SPOTIFY_CLIENT_SECRET: 'secret', SPOTIFY_REFRESH_TOKEN: 'token',
    })
    s = await import('../app/data/getSpotify.js')
})

test('Redis down: read straight from Spotify, kept for hours', async () => {
    const start = Date.now()
    assert.equal((await s.getRecentlyPlayed()).length, 2)
    assert.equal((await s.getTop()).tracks.short_term.length, 1)
    assert.equal(lives.at(-1), 'hours')
    assert.equal(await s.getNowPlaying(), null)
    assert.equal(await s.getRecentAt(), undefined)
    assert.ok(Date.now() - start < 8000, `took ${Date.now() - start} ms`)
})
