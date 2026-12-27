import { cacheLife } from 'next/cache'

// Every song I play, kept from the day this started, since Spotify itself only remembers my last 50. A job asks
// Spotify for those every half hour (see app/api/spotify/record and .github/workflows/record-plays.yml) and saves any
// new ones here, in a Redis database (Upstash, added to the project from Vercel's Storage tab). It's set up with the
// variables Vercel adds for it: KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL and
// UPSTASH_REDIS_REST_TOKEN). Without them nothing is kept, and the page counts from the last 50 plays alone.
//
// What's kept:
//   plays         every play, once (by when it was played): its time, song id, name, artists and length
//   plays:n       how many songs I played each day (in Brisbane time), by date: { '2026-12-27': 12, ... }
//   plays:ms      how long they came to each day, in milliseconds
//   plays:since   when the first play was kept

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
export const keeping = Boolean(url && token)

// Send Redis commands in one go (Upstash's pipeline); returns each one's result.
const redis = async (commands) => {
    const response = await fetch(`${url}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(commands),
        cache: 'no-store',
    })
    if (!response.ok) throw new Error(`The database answered ${response.status}`)
    return (await response.json()).map(({ result, error }) => {
        if (error) throw new Error(error)
        return result
    })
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
        // Upstash gives a hash back as a flat list: field, value, field, value
        const days = {}
        for (let i = 0; i < counts.length; i += 2) days[counts[i]] = { n: Number(counts[i + 1]), ms: 0 }
        for (let i = 0; i < lengths.length; i += 2) if (days[lengths[i]]) days[lengths[i]].ms = Number(lengths[i + 1])
        return { since, days }
    } catch (error) {
        console.error('Could not read the plays kept:', error)
        return null
    }
}
