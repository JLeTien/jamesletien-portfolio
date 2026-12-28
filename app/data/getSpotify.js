import { cacheLife } from 'next/cache'
import { decode } from './getFilms'
import { keepArtistImages, keepPlays, keptRecent, keptTop } from './plays'
import { keeping, redis } from './redis'

// What I'm listening to, straight from my Spotify account through the Spotify Web API.
// It's set up with three environment variables (on Vercel, and in .env.local on your computer):
//   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET   from the app in the Spotify Developer Dashboard
//   SPOTIFY_REFRESH_TOKEN                      my long-lived sign-in; get it once at /api/spotify/connect under `npm run dev`
//   SPOTIFY_API_URL, SPOTIFY_ACCOUNTS_URL      optional, only to point at a stand-in Spotify when testing
// Every function returns something empty rather than failing, so the page still loads when Spotify can't be reached.
//
// Spotify limits how often an app may ask, and once it's asked too often it turns every request away for as long as
// a day. So what's read is saved in Redis (redis.js) and shared by every server: the page shows what's saved, and
// only when that's grown old does one server read it afresh, while the rest keep showing what's saved. When Spotify
// says to wait, nothing asks it again until then. Without Redis (as on a computer with no REDIS_URL), it's read
// straight from Spotify each time the page is built.
const api = process.env.SPOTIFY_API_URL || 'https://api.spotify.com/v1'
const accounts = process.env.SPOTIFY_ACCOUNTS_URL || 'https://accounts.spotify.com'
const key = (name) => `listening:spotify:${name}`

// ---- Asking Spotify ------------------------------------------------------------------------------------------

// When Spotify said to stop asking until: kept here for this server, and in Redis for every server.
let blockedUntil = 0

// Whether Spotify has asked to be left alone for now.
async function blocked() {
    if (Date.now() < blockedUntil) return true
    if (keeping) {
        try {
            const [until] = await redis([['GET', key('blocked')]])
            blockedUntil = Number(until) || 0
        } catch (error) {
            console.error('Could not check whether Spotify asked to wait:', error.message)
        }
    }
    return Date.now() < blockedUntil
}

// When Spotify answers 429 (too many requests), it says in Retry-After how many seconds to wait.
async function block(response) {
    const seconds = Number(response.headers.get('retry-after')) || 60
    blockedUntil = Date.now() + seconds * 1000
    console.error(`Spotify asked to wait ${Math.round(seconds / 60)} minutes`)
    if (keeping) await redis([['SET', key('blocked'), blockedUntil, 'PX', seconds * 1000]]).catch(() => {})
}

// When the page can expect to read Spotify again, or 0 if it can now.
export const spotifyBlockedUntil = async () => (await blocked()) ? blockedUntil : 0

// How long to wait for Spotify to answer.
const wait = 10 * 1000

// A short-lived access token (Spotify's last an hour), swapped for the refresh token and reused for 50 minutes,
// by this server and, through Redis, every other.
let token = null
async function getToken() {
    if (token && Date.now() < token.until) return token.value
    if (keeping) {
        const [saved] = await redis([['GET', key('token')]]).catch(() => [null])
        if (saved) {
            token = { value: saved, until: Date.now() + 60 * 1000 }  // checked again in a minute, in case it was replaced
            return saved
        }
    }
    const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refresh } = process.env
    if (!id || !secret || !refresh) throw new Error('Spotify is not set up')
    const response = await fetch(`${accounts}/api/token`, {
        method: 'POST',
        headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }),
        signal: AbortSignal.timeout(wait),
    })
    if (response.status === 429) await block(response)
    if (!response.ok) throw new Error(`Spotify answered ${response.status} when signing in`)
    const { access_token: value } = await response.json()
    token = { value, until: Date.now() + 50 * 60 * 1000 }
    if (keeping) await redis([['SET', key('token'), value, 'EX', 50 * 60]]).catch(() => {})
    return value
}

// Forget the token, as when Spotify no longer accepts it.
const forgetToken = async () => {
    token = null
    if (keeping) await redis([['DEL', key('token')]]).catch(() => {})
}

// GET a path from the Web API as JSON. Null when nothing came back (204, as when nothing is playing). Gives up after
// `wait`, so a Spotify that's down and not answering never holds the page up.
const spotify = async (path) => {
    if (Date.now() < blockedUntil) throw new Error('Spotify asked to wait')
    const response = await fetch(`${api}${path}`, { headers: { Authorization: `Bearer ${await getToken()}` }, signal: AbortSignal.timeout(wait) })
    if (response.status === 204) return null
    if (response.status === 429) await block(response)
    if (response.status === 401) await forgetToken()
    if (!response.ok) throw new Error(`Spotify answered ${response.status} for ${path.split('?')[0]}`)
    return response.json()
}

// Spotify often lists a playlist cover only at 300px (its address has the size code da84 for a cover I uploaded,
// 1e02 for one that's an album's art), which looks soft at the size the page shows it. The same picture is there at
// full size under another code: bebb for an uploaded cover (as large as it was uploaded), b273 for album art (640px).
const larger = (url) => url
    ?.replace('/image/ab67706c0000da84', '/image/ab67706c0000bebb')
    .replace('/image/ab67616d00001e02', '/image/ab67616d0000b273')

// The largest picture, which next/image scales down to the size shown.
const picture = (images) => larger(images?.slice().sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0]?.url) ?? null

// A song (or podcast episode), with just what the page shows.
const shape = (item) => item && {
    id: item.id ?? item.uri,
    name: item.name,
    artists: item.artists?.map((artist) => ({ id: artist.id ?? null, name: artist.name, link: artist.external_urls?.spotify ?? null }))
        ?? (item.show ? [{ name: item.show.name, link: item.show.external_urls?.spotify ?? null }] : []),
    album: item.album?.name ?? null,
    albumId: item.album?.id ?? null,
    albumLink: item.album?.external_urls?.spotify ?? null,
    albumArtists: item.album?.artists?.map((artist) => artist.name) ?? [],
    image: picture(item.album?.images ?? item.images),
    link: item.external_urls?.spotify ?? null,
    duration: item.duration_ms ?? null,
    year: Number(item.album?.release_date?.slice(0, 4)) || null,  // when it came out
}

// The time ranges Spotify works out top tracks and artists over; `short` is for where there's little room.
export const ranges = [
    { key: 'short_term', label: 'Last 4 weeks', short: '4 weeks' },
    { key: 'medium_term', label: 'Last 6 months', short: '6 months' },
    { key: 'long_term', label: 'Last year', short: '1 year' },
]

// The most songs read from each playlist; its dialog links to Spotify for the rest.
const perPlaylist = 100

// ---- What's read ---------------------------------------------------------------------------------------------
// Each reads afresh from Spotify and throws if it can't. `fresh` is how long what's read is shown before it's read
// again, `standIn` (if any) makes something like it from the plays kept (plays.js) for when Spotify can't be reached
// and nothing was saved, and `empty` is what the page gets when there's nothing at all.

const reads = {
    // The last 50 songs played, newest first, each with when it was played. Spotify keeps no more than that.
    // `from` is where I pressed play: a playlist, an album, an artist's page, Liked Songs ('collection'), or null for
    // anything else (search, the queue); `fromUri` says which one.
    recent: {
        fresh: 2 * 60 * 1000,
        empty: [],
        standIn: keptRecent,
        read: async () => {
            const recent = await spotify('/me/player/recently-played?limit=50')
            return (recent?.items ?? []).map(({ track, played_at: played, context }) => ({ ...shape(track), id: `${track.id ?? track.uri}-${played}`, played, from: context?.type ?? null, fromUri: context?.uri ?? null }))
        },
    },

    // My 50 most played songs and artists over each range (the page lists the first few, and compares ranges to see
    // what's rising): { tracks: { short_term: [...], ... }, artists: { ... } }.
    top: {
        fresh: 3 * 60 * 60 * 1000,
        empty: { tracks: {}, artists: {} },
        standIn: keptTop,
        read: async () => {
            const read = (type, range, limit) => spotify(`/me/top/${type}?limit=${limit}&time_range=${range}`).then((top) => top?.items ?? [])
            const [tracks, artists] = await Promise.all([['tracks', 50], ['artists', 50]].map(([type, limit]) =>
                Promise.all(ranges.map(({ key }) => read(type, key, limit)))))
            return {
                tracks: Object.fromEntries(ranges.map(({ key }, i) => [key, tracks[i].map(shape)])),
                artists: Object.fromEntries(ranges.map(({ key }, i) => [key, artists[i].map((artist) => ({
                    id: artist.id, name: artist.name, image: picture(artist.images), link: artist.external_urls?.spotify ?? null,
                }))])),
            }
        },
    },

    // My public playlists (ones I made, and public ones I follow), each with its first songs. Private playlists are left out.
    playlists: {
        fresh: 3 * 60 * 60 * 1000,
        empty: { playlists: [], profile: null },
        read: async () => {
            const [me, list] = await Promise.all([spotify('/me'), spotify('/me/playlists?limit=50')])
            const playlists = await Promise.all((list?.items ?? []).filter((playlist) => playlist?.public).map(async (playlist) => {
                const items = []
                for (let offset = 0; offset < Math.min(playlist.items?.total ?? 0, perPlaylist); offset += 50) {
                    const page = await spotify(`/playlists/${playlist.id}/items?limit=50&offset=${offset}`)
                    items.push(...(page?.items ?? []))
                    if (!page?.next) break
                }
                return {
                    id: playlist.id,
                    name: playlist.name,
                    description: decode(playlist.description?.replace(/<[^>]+>/g, '') ?? '').trim(),
                    image: picture(playlist.images),
                    link: playlist.external_urls?.spotify ?? null,
                    total: playlist.items?.total ?? items.length,
                    collaborative: playlist.collaborative,
                    owner: playlist.owner?.id === me?.id ? null : playlist.owner?.display_name ?? null,  // null when it's mine
                    tracks: items.filter((entry) => entry.item && !entry.is_local).map((entry, i) => ({ ...shape(entry.item), id: `${entry.item.id}-${i}` })),
                }
            }))
            return { playlists, profile: me?.external_urls?.spotify ?? null }
        },
    },

    // How many songs I've liked each month, from the day each song in Liked Songs was saved, oldest month first, and the
    // last 50 I liked, newest first, each with when: { total, months: [{ month: '2025-01', n: 12 }, ...], recent, full }.
    // The whole list is read (50 at a time, a few pages at once) once a week, `full` saying when; between, only the
    // songs liked since the saved copy, usually one page. If the count doesn't then add up (a song was unliked), it's
    // read whole again.
    liked: {
        fresh: 3 * 60 * 60 * 1000,
        empty: { total: 0, months: [], recent: [], full: 0 },
        read: async () => {
            const first = await spotify('/me/tracks?limit=50')
            const total = first?.total ?? 0
            const before = keeping ? await redis([['GET', key('liked')]]).then(([json]) => json && JSON.parse(json).data, () => null) : null
            const newest = before?.recent?.[0]?.liked
            if (before?.months && newest && Date.now() - (before.full ?? 0) < 7 * 24 * 60 * 60 * 1000) {
                const since = []
                for (let page = first, offset = 0; ;) {
                    const items = page?.items ?? []
                    const end = items.findIndex((entry) => !entry.added_at || entry.added_at <= newest)
                    since.push(...(end === -1 ? items : items.slice(0, end)))
                    if (end !== -1 || !page?.next || since.length > 500) break
                    offset += 50
                    page = await spotify(`/me/tracks?limit=50&offset=${offset}`)
                }
                if (since.length <= 500 && before.total + since.length === total) {
                    const counts = Object.fromEntries(before.months.map(({ month, n }) => [month, n]))
                    for (const { added_at: added } of since) if (added) counts[added.slice(0, 7)] = (counts[added.slice(0, 7)] ?? 0) + 1
                    return { total, months: monthsOf(counts), recent: [...since.map(likedSong).filter(Boolean), ...before.recent].slice(0, 50), full: before.full }
                }
            }
            const items = [...(first?.items ?? [])]
            const offsets = []
            for (let offset = 50; offset < total; offset += 50) offsets.push(offset)
            for (let i = 0; i < offsets.length; i += 5) {
                const pages = await Promise.all(offsets.slice(i, i + 5).map((offset) => spotify(`/me/tracks?limit=50&offset=${offset}`)))
                for (const page of pages) items.push(...(page?.items ?? []))
            }
            const counts = {}
            for (const { added_at: added } of items) if (added) counts[added.slice(0, 7)] = (counts[added.slice(0, 7)] ?? 0) + 1
            return { total, months: monthsOf(counts), recent: items.slice(0, 50).map(likedSong).filter(Boolean), full: Date.now() }
        },
    },
}

// A song from Liked Songs, with when I liked it; null for one Spotify no longer has.
const likedSong = ({ track, added_at: liked }) => track ? { ...shape(track), id: `${track.id}-liked`, liked } : null

// Songs liked each month, from { '2025-01': 12, ... }: every month from the first like to now, so a month with none
// still shows as a gap.
function monthsOf(counts) {
    const months = []
    const start = Object.keys(counts).filter((month) => counts[month] > 0).sort()[0]
    if (!start) return months
    const now = new Date()
    for (let [y, m] = start.split('-').map(Number); y < now.getUTCFullYear() || (y === now.getUTCFullYear() && m <= now.getUTCMonth() + 1); m === 12 ? (y++, m = 1) : m++) {
        const month = `${y}-${String(m).padStart(2, '0')}`
        months.push({ month, n: counts[month] ?? 0 })
    }
    return months
}

// Read one afresh and save it. Reading recent plays also keeps any new ones (plays.js); `kept` says how many, and
// `saved` whether it was saved (it isn't without Redis, or when Redis can't be reached; what was read still is shown).
export async function refresh(name) {
    const data = await reads[name].read()
    let kept = 0, saved = false
    if (keeping) {
        try {
            const at = Date.now()
            await redis([['SET', key(name), JSON.stringify({ at, data })], ['SET', key(`${name}:at`), at]])
            saved = true
        } catch (error) {
            console.error(`Could not save ${name}:`, error.message)
        }
        if (name === 'recent') kept = await keepPlays(data).catch((error) => (console.error('Could not keep my plays:', error), 0))
        if (name === 'top') await keepArtistImages(Object.values(data.artists).flat()).catch((error) => console.error('Could not keep the artists’ photos:', error.message))
    }
    return { data, kept, saved }
}

// Read afresh and save each of `names` whose saved copy is missing or older than `age` (ms), one at a time, stopping
// if Spotify asks to wait. Lets the record job keep a recent copy of everything saved even when no one visits, so
// there's always something to show if Spotify can't be reached later. Says which were saved.
export async function refreshOld(names, age) {
    if (!keeping) return []
    const done = []
    for (const name of names) {
        if (await blocked()) break
        try {
            const [json] = await redis([['GET', key(name)]])
            if (json && Date.now() - JSON.parse(json).at < age) continue
            const [mine] = await redis([['SET', key(`reading:${name}`), 1, 'NX', 'EX', 60]])
            if (mine !== 'OK') continue
            await refresh(name)
            done.push(name)
        } catch (error) {
            console.error(`Could not save ${name} from Spotify:`, error.message)
        }
    }
    return done
}

// What's saved, read afresh first if it's grown old and Spotify can be asked (by one server at a time: the others
// show what's saved meanwhile). Failing those, what the plays kept can stand in with. `ok` is false when what's shown
// isn't from Spotify. `life` is how long the page may keep it: a minute or so when it's from Redis (which is checked
// again then) or there's nothing yet, and hours when it was read straight from Spotify without being saved (without
// Redis, or when Redis is down), so Spotify isn't asked for everything every minute.
async function saved(name) {
    const { empty, fresh } = reads[name]
    let stored = null
    if (keeping) {
        try {
            const [json] = await redis([['GET', key(name)]])
            stored = json ? JSON.parse(json) : null
        } catch (error) {
            console.error(`Could not read the saved ${name} songs:`, error.message)
        }
        if (stored && Date.now() - stored.at < fresh) return { data: stored.data, ok: true, life: 'minutes' }
    }
    try {
        if (!(await blocked())) {
            // one server at a time reads it; if Redis can't say whose turn it is, this one reads it anyway
            const [mine] = keeping
                ? await redis([['SET', key(`reading:${name}`), 1, 'NX', 'EX', 60]]).catch(() => ['OK'])
                : ['OK']
            if (mine === 'OK') {
                const { data, saved: put } = await refresh(name)
                return { data, ok: true, life: put ? 'minutes' : 'hours' }
            }
        }
    } catch (error) {
        console.error(`Could not read ${name} from Spotify:`, error.message)
    }
    if (stored) return { data: stored.data, ok: true, life: 'minutes' }
    try {
        const stand = await reads[name].standIn?.()
        if (stand && (!Array.isArray(stand) || stand.length)) return { data: stand, ok: false, life: 'minutes' }
    } catch (error) {
        console.error(`Could not make up ${name} from the plays kept:`, error.message)
    }
    return { data: empty, ok: false, life: 'minutes' }
}

// ---- For the page --------------------------------------------------------------------------------------------
// With Redis, each checks what's saved every minute or so; without it, each keeps what Spotify said for hours (recent
// plays for minutes), and tries again in a minute when Spotify couldn't be reached.

export async function getRecentlyPlayed() {
    'use cache'
    const { data } = await saved('recent')
    cacheLife('minutes')
    return data
}

export async function getTop() {
    'use cache'
    const { data, life } = await saved('top')
    cacheLife(life)
    return data
}

export async function getPlaylists() {
    'use cache'
    const { data, life } = await saved('playlists')
    cacheLife(life)
    return data
}

export async function getLiked() {
    'use cache'
    const { data, life } = await saved('liked')
    cacheLife(life)
    return data
}

// When my recent plays were last read from Spotify, so the page can say how old they are once Spotify can't be
// reached: a time (ms), null if they've never been read and the page shows the plays kept instead, or undefined when
// it isn't known (no Redis, which means they were just read).
export async function getRecentAt() {
    'use cache'
    cacheLife('minutes')
    if (!keeping) return undefined
    try {
        const [at] = await redis([['GET', key('recent:at')]])
        return Number(at) || null
    } catch {
        return undefined
    }
}

// What's playing right now, or null. `at` is when it was read, so the page can move the progress bar on from there.
// Saved for 20 seconds, so however many people have the page open, Spotify is asked at most three times a minute.
export async function getNowPlaying() {
    'use cache'
    cacheLife({ stale: 30, revalidate: 20, expire: 60 })
    if (keeping) {
        try {
            const [json] = await redis([['GET', key('now')]])
            if (json) return JSON.parse(json)  // 'null' when nothing was playing
        } catch (error) {
            console.error('Could not read what was last playing:', error.message)
        }
    }
    if (await blocked()) return null
    try {
        const now = await spotify('/me/player/currently-playing?additional_types=track,episode')
        const playing = now?.item ? { track: shape(now.item), playing: now.is_playing, progress: now.progress_ms ?? 0, at: Date.now() } : null
        if (keeping) await redis([['SET', key('now'), JSON.stringify(playing), 'PX', 20 * 1000]]).catch(() => {})
        return playing
    } catch (error) {
        // shown as nothing playing (so the last song played) for the next 20 seconds, rather than asked again at once
        console.error('Could not read what is playing on Spotify:', error.message)
        if (keeping) await redis([['SET', key('now'), 'null', 'PX', 20 * 1000]]).catch(() => {})
        return null
    }
}
