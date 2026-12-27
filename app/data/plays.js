import { cacheLife } from 'next/cache'
import { createClient } from 'redis'

// Every song I play, kept from the day this started, since Spotify itself only remembers my last 50 (and lists a song
// only once it has played for about 30 seconds). A job asks Spotify for those every half hour (see
// app/api/spotify/record and .github/workflows/record-plays.yml) and saves any new ones here, in the Redis database
// added to the project from Vercel's Storage tab, found through the REDIS_URL environment variable Vercel adds for it
// (KV_URL works too). Without one, nothing is kept and the page counts from the last 50 plays alone.
//
// Time listened: Spotify says when each song started and how long it is, not how long I listened. So a song counts
// until the next one started, at most its full length (a skip counts for the seconds it played, a pause for no more
// than the song). The newest play counts in full until the next one comes, then it's corrected.
//
// What's kept (all under listening:):
//   plays          every play once, in time order: `${when it started}|${song id}`
//   play           what each play was: song, artists, album, cover, length, time counted, where it was played from
//   day:n, day:ms  songs and time each day, by date in Brisbane time ('2026-12-27')
//   hour:n         songs by hour of the day (0 to 23, Brisbane time), over all time
//   song:n, song:ms, artist:n, artist:ms, album:n, album:ms   songs and time for each song, artist and album, by id
//   from:n         songs by where I pressed play: playlist, album, artist, collection (Liked Songs) or other
//   list:n         songs by the playlist, album or artist page they were played from, by its Spotify uri
//   names          what each id is called: 'song:<id>', 'artist:<id>', 'album:<id>'
//   total          { n, ms } over all time
//   since          when the first play kept started
//   last           the newest play kept, and the time counted for it, for correcting when the next comes

const address = process.env.REDIS_URL ?? process.env.KV_URL
export const keeping = Boolean(address)
const key = (name) => `listening:${name}`

// One connection, opened the first time it's needed and reused while the server stays up (it reconnects by itself
// if dropped). If it can't open, the next call tries again.
let connection
const connect = () => connection ??= createClient({ url: address, socket: { connectTimeout: 5000 } })
    .on('error', (error) => console.error('The database:', error.message))
    .connect()
    .catch((error) => { connection = undefined; throw error })

// Send Redis commands together (they go down the connection in one go); returns each one's result.
const redis = async (commands) => {
    if (commands.length === 0) return []
    const client = await connect()
    return Promise.all(commands.map((command) => client.sendCommand(command.map(String))))
}

const timeZone = 'Australia/Brisbane'
// The date a play falls on in my time zone, as YYYY-MM-DD, and its hour of the day.
export const dayOf = (time) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(time))
const hourOf = (time) => Number(new Intl.DateTimeFormat('en-AU', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(new Date(time)))

// The counters a play adds to: one more play and `ms` of time; or, with `n` 0, a correction to its time alone.
const counts = (play, ms, n = 1) => [
    ...(n ? [
        ['HINCRBY', key('day:n'), dayOf(play.t), n], ['HINCRBY', key('hour:n'), hourOf(play.t), n], ['HINCRBY', key('total'), 'n', n],
        ['HINCRBY', key('song:n'), play.id, n], ['HINCRBY', key('from:n'), play.from ?? 'other', n],
        ...(play.list ? [['HINCRBY', key('list:n'), play.list, n]] : []),
        ...(play.album ? [['HINCRBY', key('album:n'), play.album.id, n]] : []),
        ...play.artists.map((artist) => ['HINCRBY', key('artist:n'), artist.id, n]),
    ] : []),
    ['HINCRBY', key('day:ms'), dayOf(play.t), ms], ['HINCRBY', key('total'), 'ms', ms], ['HINCRBY', key('song:ms'), play.id, ms],
    ...(play.album ? [['HINCRBY', key('album:ms'), play.album.id, ms]] : []),
    ...play.artists.map((artist) => ['HINCRBY', key('artist:ms'), artist.id, ms]),
]

// Keep any of these plays (from getRecentlyPlayed) not already kept, and add them to the counts. Returns how many
// were new.
export async function keepPlays(recent) {
    if (!keeping || recent.length === 0) return 0
    // what's kept of each, oldest first
    const plays = recent.map((song) => ({
        t: song.played,
        id: song.id.split('-')[0],
        name: song.name,
        artists: song.artists.map((artist) => ({ id: artist.id ?? artist.name, name: artist.name })),
        album: song.albumId ? { id: song.albumId, name: song.album } : null,
        image: song.image,
        length: song.duration ?? 0,
        from: song.from,
        list: song.fromUri ?? null,
    })).sort((a, b) => a.t.localeCompare(b.t))

    const members = plays.map((play) => `${play.t}|${play.id}`)
    const added = await redis(plays.map((play, i) => ['ZADD', key('plays'), 'NX', new Date(play.t).getTime(), members[i]]))
    const fresh = plays.map((play, i) => ({ ...play, member: members[i] })).filter((_, i) => added[i] === 1)
    if (fresh.length === 0) return 0

    // each new play counts until the next one started, the newest in full for now
    const start = (play) => new Date(play.t).getTime()
    const fair = (play, next) => Math.max(0, Math.min(play.length, start(next) - start(play)))
    fresh.forEach((play, i) => { play.ms = fresh[i + 1] ? fair(play, fresh[i + 1]) : play.length })

    const commands = []
    // the play that was newest before: now the next has come, count it only up to when that one started
    const [before] = await redis([['GET', key('last')]])
    const last = before ? JSON.parse(before) : null
    if (last && last.t < fresh[0].t) {
        const ms = fair(last, fresh[0])
        if (ms !== last.ms) commands.push(...counts(last, ms - last.ms, 0), ['HSET', key('play'), last.member, JSON.stringify({ ...last, ms })])
    }
    for (const play of fresh) {
        commands.push(['HSET', key('play'), play.member, JSON.stringify(play)], ...counts(play, play.ms))
        commands.push(['HSET', key('names'), `song:${play.id}`, play.name])
        for (const artist of play.artists) commands.push(['HSET', key('names'), `artist:${artist.id}`, artist.name])
        if (play.album) commands.push(['HSET', key('names'), `album:${play.album.id}`, play.album.name])
    }
    const newest = fresh.at(-1)
    if (!last || last.t < newest.t) commands.push(['SET', key('last'), JSON.stringify(newest)])
    commands.push(['SET', key('since'), fresh[0].t, 'NX'])
    await redis(commands)
    return fresh.length
}

// The songs I've played each day since keeping began, and the time: { since, days: { '2026-12-27': { n, ms } } },
// or null when nothing is kept.
export async function getPlayHistory() {
    'use cache'
    cacheLife('minutes')
    if (!keeping) return null
    try {
        const [n, ms, since] = await redis([['HGETALL', key('day:n')], ['HGETALL', key('day:ms')], ['GET', key('since')]])
        if (!since) return null
        // a hash comes back as a flat list: field, value, field, value
        const days = {}
        for (let i = 0; i < n.length; i += 2) days[n[i]] = { n: Number(n[i + 1]), ms: 0 }
        for (let i = 0; i < ms.length; i += 2) if (days[ms[i]]) days[ms[i]].ms = Number(ms[i + 1])
        return { since, days }
    } catch (error) {
        console.error('Could not read the plays kept:', error)
        return null
    }
}

// The plays kept under the first way of keeping them, before there was more to each; cleared once, when the new way
// starts, since Spotify's last 50 (which the new way keeps straight away) still hold them all.
export const clearOldKeys = () => keeping ? redis([['DEL', 'plays', 'plays:n', 'plays:ms', 'plays:since']]) : []
