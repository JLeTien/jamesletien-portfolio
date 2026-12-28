import { cacheLife } from 'next/cache'
import { keeping, redis, transaction } from './redis'

// Every song I play, kept from the day this started, since Spotify itself only remembers my last 50 (and lists a song
// only once it has played for about 30 seconds). A job asks Spotify for those every half hour (see
// app/api/spotify/record and .github/workflows/record-plays.yml), as does the Listening page whenever it reads them
// afresh (getSpotify.js), and any new ones are saved here, in Redis (redis.js). Without it, nothing is kept and the
// page counts from the last 50 plays alone.
//
// Time listened: Spotify says when each song was played and how long it is, not how long I listened. Its time for a
// play is when the song ended (the gaps between plays match the later song's length, less any crossfade), so a song
// counts from the end of the one before, at most its full length: a skip counts the seconds it played, a pause or a
// break between sessions no more than the song. The first play kept counts in full.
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
//   artist:image   each artist's photo, by id, from my top artists (for standing in for Spotify)
//   total          { n, ms } over all time
//   since          when the first play kept was played
//   gaps           list of { after, before }: times between which plays may be missing, as when Spotify couldn't be
//                  asked for long enough that more than 50 songs went by
//   version        how the counts were worked out; when it's behind, they're worked out again from every play
//   keeping        held for a moment by the server saving plays, so two never count the same play

export { keeping }
const key = (name) => `listening:${name}`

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

// What's kept of a play from getRecentlyPlayed (whose id is the song's, then when it was played).
const toPlay = (song) => ({
    t: song.played,
    id: song.id.endsWith(`-${song.played}`) ? song.id.slice(0, -song.played.length - 1) : song.id,
    name: song.name,
    artists: song.artists.map((artist) => ({ id: artist.id ?? artist.name, name: artist.name })),
    album: song.albumId ? { id: song.albumId, name: song.album } : null,
    image: song.image,
    length: song.duration ?? 0,
    from: song.from,
    list: song.fromUri ?? null,
})
const member = (play) => `${play.t}|${play.id}`
const at = (play) => new Date(play.t).getTime()
const inOrder = (a, b) => a.t.localeCompare(b.t) || a.id.localeCompare(b.id)
// The time a play counts for, given the play before it (or none, for the first kept).
const listened = (play, before) => Math.max(0, Math.min(play.length, before ? at(play) - at(before) : play.length))
// What each play's name, artists' and album's say, for reading the counts later.
const names = (play) => [
    `song:${play.id}`, play.name,
    ...play.artists.flatMap((artist) => [`artist:${artist.id}`, artist.name]),
    ...(play.album ? [`album:${play.album.id}`, play.album.name] : []),
]

// How the counts are worked out now: 2 counts each play from the end of the one before (1 counted it to the start of
// the next, taking Spotify's time for a play as when it began).
const version = 2
const counters = ['day:n', 'day:ms', 'hour:n', 'total', 'song:n', 'song:ms', 'artist:n', 'artist:ms', 'album:n', 'album:ms', 'from:n', 'list:n']

// Work every count out again from the plays kept, as one transaction, and mark them as worked out the current way.
// Run when the way of counting changes; nothing is lost, as the plays themselves are kept whole.
async function recount() {
    const [members] = await redis([['ZRANGE', key('plays'), 0, -1]])
    const [stored] = members.length ? await redis([['HMGET', key('play'), ...members]]) : [[]]
    const plays = stored.flatMap((json, i) => json ? [{ ...JSON.parse(json), member: members[i] }] : []).sort(inOrder)
    // add the counts up here, then write each counter whole
    const tally = {}
    plays.forEach((play, i) => {
        play.ms = listened(play, plays[i - 1])
        for (const [, name, field, n] of counts(play, play.ms)) {
            tally[name] ??= {}
            tally[name][field] = (tally[name][field] ?? 0) + n
        }
    })
    const commands = [['DEL', ...counters.map(key), key('last'), 'plays', 'plays:n', 'plays:ms', 'plays:since']]
    for (const [name, fields] of Object.entries(tally)) commands.push(['HSET', name, ...Object.entries(fields).flat()])
    if (plays.length > 0) {
        commands.push(['HSET', key('play'), ...plays.flatMap(({ member, ...play }) => [member, JSON.stringify({ ...play, member })])])
        commands.push(['HSET', key('names'), ...plays.flatMap(names)])
        commands.push(['SET', key('since'), plays[0].t])
    }
    commands.push(['SET', key('version'), version])
    await transaction(commands)
    return plays.length
}

// Keep any of these plays (from getRecentlyPlayed) not already kept, and add them to the counts. Returns how many
// were new. One server at a time; another trying meanwhile keeps none, leaving them for the next try (Spotify still
// lists them). All of a try is saved as one transaction, so a failure part way never leaves a play half counted.
export async function keepPlays(recent) {
    if (!keeping || recent.length === 0) return 0
    const [mine] = await redis([['SET', key('keeping'), 1, 'NX', 'EX', 30]])
    if (mine !== 'OK') return 0
    try {
        const [counted] = await redis([['GET', key('version')]])
        if (Number(counted) !== version) await recount()

        const plays = [...new Map(recent.map(toPlay).map((play) => [member(play), play])).values()].sort(inOrder)
        const known = await redis(plays.map((play) => ['ZSCORE', key('plays'), member(play)]))
        const fresh = plays.filter((_, i) => known[i] === null)
        if (fresh.length === 0) return 0

        // the kept play just before the first new one, and any kept after it, whose time a new play before them changes
        const from = at(fresh[0])
        const [[prior], after] = await redis([
            ['ZREVRANGEBYSCORE', key('plays'), `(${from}`, '-inf', 'LIMIT', 0, 1],
            ['ZRANGEBYSCORE', key('plays'), from, '+inf'],
        ])
        const near = [...(prior ? [prior] : []), ...after]
        const [stored] = near.length ? await redis([['HMGET', key('play'), ...near]]) : [[]]
        const kept = stored.flatMap((json, i) => json ? [{ ...JSON.parse(json), member: near[i], kept: true }] : [])
        const all = [...kept, ...fresh.map((play) => ({ ...play, member: member(play) }))].sort(inOrder)

        const commands = []
        all.forEach((play, i) => {
            if (play.member === prior) return  // its own time hangs on the one before it, which doesn't change
            const ms = listened(play, all[i - 1])
            const saved = { ...play, ms }
            delete saved.kept
            if (play.kept) {
                if (ms !== play.ms) commands.push(...counts(play, ms - (play.ms ?? 0), 0), ['HSET', key('play'), play.member, JSON.stringify(saved)])
                return
            }
            commands.push(
                ['ZADD', key('plays'), at(play), play.member],
                ['HSET', key('play'), play.member, JSON.stringify(saved)],
                ['HSET', key('names'), ...names(play)],
                ...counts(play, ms),
            )
        })
        if (!prior) commands.push(['SET', key('since'), fresh[0].t])
        // none of Spotify's last 50 was kept yet, though older ones were: some between may never have been seen
        if (prior && plays.length >= 50 && fresh.length === plays.length) {
            const before = kept.find((play) => play.member === prior)
            commands.push(['RPUSH', key('gaps'), JSON.stringify({ after: before?.t ?? null, before: fresh[0].t })])
        }
        await transaction(commands)
        return fresh.length
    } finally {
        await redis([['DEL', key('keeping')]]).catch(() => {})
    }
}

// How much is kept, in short: how many plays, the songs and time over all time, and how many gaps there may be.
export async function keptTotals() {
    if (!keeping) return null
    const [plays, [n, ms], gaps] = await redis([['ZCARD', key('plays')], ['HMGET', key('total'), 'n', 'ms'], ['LLEN', key('gaps')]])
    return { plays, songs: Number(n) || 0, ms: Number(ms) || 0, gaps }
}

// Everything kept, for using the numbers elsewhere: the totals, each day, each hour of the day, each song, artist
// and album (most played first, with names), where I played from, any gaps, and with `withPlays`, every play.
export async function exportPlays({ withPlays = false } = {}) {
    if (!keeping) return null
    const hashes = [...counters, 'names']
    const [counted, ...rest] = await redis([['ZCARD', key('plays')], ...hashes.map((name) => ['HGETALL', key(name)]),
        ['GET', key('since')], ['LRANGE', key('gaps'), 0, -1]])
    const read = Object.fromEntries(hashes.map((name, i) => {
        const flat = rest[i]
        const fields = {}
        for (let j = 0; j < flat.length; j += 2) fields[flat[j]] = name === 'names' ? flat[j + 1] : Number(flat[j + 1])
        return [name, fields]
    }))
    const [since, gaps] = rest.slice(hashes.length)
    const each = (kind) => Object.entries(read[`${kind}:n`])
        .map(([id, n]) => ({ id, name: read.names[`${kind}:${id}`] ?? null, n, ms: read[`${kind}:ms`][id] ?? 0 }))
        .sort((a, b) => b.n - a.n || b.ms - a.ms)
    const out = {
        since,
        plays: counted,
        total: { n: read.total.n ?? 0, ms: read.total.ms ?? 0 },
        days: Object.fromEntries(Object.keys(read['day:n']).sort().map((day) => [day, { n: read['day:n'][day], ms: read['day:ms'][day] ?? 0 }])),
        hours: read['hour:n'],
        from: read['from:n'],
        lists: read['list:n'],
        songs: each('song'),
        artists: each('artist'),
        albums: each('album'),
        gaps: gaps.map((gap) => JSON.parse(gap)),
    }
    if (withPlays) {
        const [members] = await redis([['ZRANGE', key('plays'), 0, -1]])
        const [stored] = members.length ? await redis([['HMGET', key('play'), ...members]]) : [[]]
        out.everyPlay = stored.flatMap((json) => {
            if (!json) return []
            const play = JSON.parse(json)
            delete play.member
            return [play]
        })
    }
    return out
}

// The songs I've played each day since keeping began, and the time, and by hour of the day:
// { since, days: { '2026-12-27': { n, ms } }, hours: [n at midnight, n at 1am, ...] },
// or null when nothing is kept.
export async function getPlayHistory() {
    'use cache'
    cacheLife('minutes')
    if (!keeping) return null
    try {
        const [n, ms, since, byHour] = await redis([['HGETALL', key('day:n')], ['HGETALL', key('day:ms')], ['GET', key('since')], ['HGETALL', key('hour:n')]])
        if (!since) return null
        // a hash comes back as a flat list: field, value, field, value
        const days = {}
        for (let i = 0; i < n.length; i += 2) days[n[i]] = { n: Number(n[i + 1]), ms: 0 }
        for (let i = 0; i < ms.length; i += 2) if (days[ms[i]]) days[ms[i]].ms = Number(ms[i + 1])
        // and the songs played in each hour of the day, 0 (midnight) to 23
        const hours = Array(24).fill(0)
        for (let i = 0; i < byHour.length; i += 2) hours[Number(byHour[i])] = Number(byHour[i + 1])
        return { since, days, hours }
    } catch (error) {
        console.error('Could not read the plays kept:', error)
        return null
    }
}

// ---- Standing in for Spotify -----------------------------------------------------------------------------------
// When Spotify can't be reached and nothing read from it was saved yet, the page still has the plays kept here: my
// last plays, and my most played songs and artists over each range, counted from them. They're shaped as
// getSpotify.js shapes what Spotify gives; what isn't kept (an artist's photo, a song's year) is left empty.

const link = (kind, id) => (id && /^[A-Za-z0-9]{22}$/.test(id) ? `https://open.spotify.com/${kind}/${id}` : null)
const asSong = (play) => ({
    id: `${play.id}-${play.t}`,
    name: play.name,
    artists: play.artists.map((artist) => ({ id: artist.id, name: artist.name, link: link('artist', artist.id) })),
    album: play.album?.name ?? null,
    albumId: play.album?.id ?? null,
    albumLink: link('album', play.album?.id),
    albumArtists: [],
    image: play.image ?? null,
    link: link('track', play.id),
    duration: play.length || null,
    year: null,
    played: play.t,
    from: play.from ?? null,
    fromUri: play.list ?? null,
})

// The plays kept that started in the last `days` days (all of them, without), newest first, at most `most`.
const keptPlays = async (days, most) => {
    const from = days ? Date.now() - days * 86400000 : '-inf'
    const [members] = await redis([['ZREVRANGEBYSCORE', key('plays'), '+inf', from, 'LIMIT', 0, most]])
    if (!members?.length) return []
    const [plays] = await redis([['HMGET', key('play'), ...members]])
    return plays.filter(Boolean).map((json) => JSON.parse(json))
}

// My last 50 plays, newest first, as getRecentlyPlayed gives them; empty when none are kept.
export async function keptRecent() {
    if (!keeping) return []
    return (await keptPlays(0, 50)).map(asSong)
}

// How far back each of Spotify's ranges reaches, in days.
const reach = { short_term: 28, medium_term: 182, long_term: 365 }

// Artists' photos, kept whenever my top artists are read from Spotify (a play doesn't say), for standing in.
export async function keepArtistImages(artists) {
    if (!keeping) return
    const pairs = artists.filter((artist) => artist.id && artist.image).flatMap((artist) => [artist.id, artist.image])
    if (pairs.length > 0) await redis([['HSET', key('artist:image'), ...pairs]])
}

// My most played songs and artists over each range, counted from the plays kept, as getTop gives them; null when
// none are kept. Ties go to the one played most lately.
export async function keptTop() {
    if (!keeping) return null
    const tracks = {}, artists = {}
    for (const [range, days] of Object.entries(reach)) {
        const plays = await keptPlays(days, 20000)
        const songs = new Map(), people = new Map()
        for (const play of plays) {
            const song = songs.get(play.id) ?? { play, n: 0 }
            song.n++
            songs.set(play.id, song)
            for (const artist of play.artists) {
                const one = people.get(artist.id) ?? { artist, n: 0 }
                one.n++
                people.set(artist.id, one)
            }
        }
        const most = (map) => [...map.values()].sort((a, b) => b.n - a.n).slice(0, 50)
        tracks[range] = most(songs).map(({ play }) => ({ ...asSong(play), id: play.id }))
        artists[range] = most(people).map(({ artist }) => ({ id: artist.id, name: artist.name, image: null, link: link('artist', artist.id) }))
    }
    // with the photos kept for them
    const ids = [...new Set(Object.values(artists).flat().map((artist) => artist.id))]
    if (ids.length > 0) {
        const [photos] = await redis([['HMGET', key('artist:image'), ...ids]]).catch(() => [[]])
        const photo = Object.fromEntries(ids.map((id, i) => [id, photos[i] ?? null]))
        for (const list of Object.values(artists)) for (const artist of list) artist.image = photo[artist.id]
    }
    return Object.values(tracks).some((list) => list.length) ? { tracks, artists } : null
}

// The albums I've played most, counted from the plays kept, for the album wheel on the Listening page: up to `most`,
// most played first, each { id, name, artist, image, link, n, ms, last } (`last` when I last played it). Empty when
// nothing is kept.
export async function getKeptAlbums(most = 30) {
    'use cache'
    cacheLife('minutes')
    if (!keeping) return []
    try {
        const albums = new Map()
        for (const play of await keptPlays(0, 20000)) {
            if (!play.album?.id) continue
            const album = albums.get(play.album.id) ?? {
                id: play.album.id, name: play.album.name, artist: play.artists[0]?.name ?? null, image: play.image ?? null,
                link: link('album', play.album.id), n: 0, ms: 0, last: play.t,
            }
            album.n++
            album.ms += play.ms ?? 0
            album.image ??= play.image
            albums.set(play.album.id, album)
        }
        return [...albums.values()].filter((album) => album.image).sort((a, b) => b.n - a.n || b.ms - a.ms).slice(0, most)
    } catch (error) {
        console.error('Could not count the albums kept:', error.message)
        return []
    }
}
