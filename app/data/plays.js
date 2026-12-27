import { cacheLife } from 'next/cache'
import { createClient } from 'redis'

// Every song I play, kept from the day this started, since Spotify itself only remembers my last 50. A job asks
// Spotify for those every half hour (see app/api/spotify/record and .github/workflows/record-plays.yml) and saves any
// new ones here, in the Redis database added to the project from Vercel's Storage tab. It's found through the
// REDIS_URL environment variable Vercel adds for it (KV_URL works too). Without one, nothing is kept and the page
// counts from the last 50 plays alone.
//
// What's kept:
//   plays         every play, once (by when it was played): its time, song id, name, artists and length
//   plays:n       how many songs I played each day (in Brisbane time), by date: { '2026-12-27': 12, ... }
//   plays:ms      how long they came to each day, in milliseconds
//   plays:since   when the first play was kept

const address = process.env.REDIS_URL ?? process.env.KV_URL
export const keeping = Boolean(address)

// One connection, opened the first time it's needed and reused while the server stays up (it reconnects by itself
// if dropped). If it can't open, the next call tries again.
let connection
const connect = () => connection ??= createClient({ url: address, socket: { connectTimeout: 5000 } })
    .on('error', (error) => console.error('The database:', error.message))
    .connect()
    .catch((error) => { connection = undefined; throw error })

// Send Redis commands together (they go down the connection in one go); returns each one's result.
const redis = async (commands) => {
    const client = await connect()
    return Promise.all(commands.map((command) => client.sendCommand(command.map(String))))
}

// The date a play falls on in my time zone, as YYYY-MM-DD.
export const dayOf = (time) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Brisbane', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(time))

// Keep any of these plays (from getRecentlyPlayed) not already kept, and add them to their day's counts.
// Returns how many were new.
export async function keepPlays(plays) {
    if (!keeping || plays.length === 0) return 0
    const members = plays.map((play) => JSON.stringify({ t: play.played, id: play.id.split('-')[0], n: play.name, a: play.artists.map((artist) => artist.name), d: play.duration ?? 0 }))
    const added = await redis(plays.map((play, i) => ['ZADD', 'plays', 'NX', new Date(play.played).getTime(), members[i]]))
    const fresh = plays.filter((_, i) => added[i] === 1)
    if (fresh.length === 0) return 0
    const oldest = fresh.reduce((a, b) => (a.played < b.played ? a : b)).played
    await redis([
        ...fresh.flatMap((play) => [['HINCRBY', 'plays:n', dayOf(play.played), 1], ['HINCRBY', 'plays:ms', dayOf(play.played), play.duration ?? 0]]),
        ['SET', 'plays:since', oldest, 'NX'],
    ])
    return fresh.length
}

// The songs I've played each day since keeping began: { since, days: { '2026-12-27': { n, ms } } }, or null when
// nothing is kept.
export async function getPlayHistory() {
    'use cache'
    cacheLife('minutes')
    if (!keeping) return null
    try {
        const [counts, lengths, since] = await redis([['HGETALL', 'plays:n'], ['HGETALL', 'plays:ms'], ['GET', 'plays:since']])
        if (!since) return null
        // a hash comes back as a flat list: field, value, field, value
        const days = {}
        for (let i = 0; i < counts.length; i += 2) days[counts[i]] = { n: Number(counts[i + 1]), ms: 0 }
        for (let i = 0; i < lengths.length; i += 2) if (days[lengths[i]]) days[lengths[i]].ms = Number(lengths[i + 1])
        return { since, days }
    } catch (error) {
        console.error('Could not read the plays kept:', error)
        return null
    }
}
