import { cacheLife } from 'next/cache'
import { decode } from './getFilms'

// What I'm listening to, straight from my Spotify account through the Spotify Web API, so nothing is copied into the site.
// It's set up with three environment variables (on Vercel, and in .env.local on your computer):
//   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET   from the app in the Spotify Developer Dashboard
//   SPOTIFY_REFRESH_TOKEN                      my long-lived sign-in; get it once at /api/spotify/connect under `npm run dev`
// Every function returns something empty rather than failing, so the page still loads when Spotify can't be reached.
const api = 'https://api.spotify.com/v1'

// A short-lived access token (Spotify's last an hour), swapped for the refresh token and reused for 50 minutes.
async function getToken() {
    'use cache'
    const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refresh } = process.env
    if (!id || !secret || !refresh) {
        cacheLife('minutes')
        return null
    }
    try {
        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }),
        })
        if (!response.ok) throw new Error(`Spotify answered ${response.status}`)
        const { access_token: token } = await response.json()
        cacheLife({ stale: 300, revalidate: 50 * 60, expire: 55 * 60 })
        return token
    } catch (error) {
        console.error('Could not sign in to Spotify:', error)
        cacheLife('minutes')
        return null
    }
}

// GET a path from the Web API as JSON. Null when nothing came back (204, as when nothing is playing).
const spotify = async (path) => {
    const token = await getToken()
    if (!token) throw new Error('Spotify is not set up')
    const response = await fetch(`${api}${path}`, { headers: { Authorization: `Bearer ${token}` } })
    if (response.status === 204) return null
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

// What's playing right now, or null. `at` is when it was read, so the page can move the progress bar on from there.
export async function getNowPlaying() {
    'use cache'
    cacheLife({ stale: 30, revalidate: 20, expire: 60 })
    try {
        const now = await spotify('/me/player/currently-playing?additional_types=track,episode')
        if (!now?.item) return null
        return { track: shape(now.item), playing: now.is_playing, progress: now.progress_ms ?? 0, at: Date.now() }
    } catch (error) {
        console.error('Could not read what is playing on Spotify:', error)
        return null
    }
}

// The last 50 songs played, newest first, each with when it was played. Spotify keeps no more than that.
export async function getRecentlyPlayed() {
    'use cache'
    try {
        const recent = await spotify('/me/player/recently-played?limit=50')
        cacheLife('minutes')
        // `from` is where I pressed play: a playlist, an album, an artist's page, Liked Songs ('collection'), or null for
        // anything else (search, the queue); `fromUri` says which one
        return (recent?.items ?? []).map(({ track, played_at: played, context }) => ({ ...shape(track), id: `${track.id}-${played}`, played, from: context?.type ?? null, fromUri: context?.uri ?? null }))
    } catch (error) {
        console.error('Could not read recently played from Spotify:', error)
        cacheLife('minutes')
        return []
    }
}

// The time ranges Spotify works out top tracks and artists over; `short` is for where there's little room.
export const ranges = [
    { key: 'short_term', label: 'Last 4 weeks', short: '4 weeks' },
    { key: 'medium_term', label: 'Last 6 months', short: '6 months' },
    { key: 'long_term', label: 'Last year', short: '1 year' },
]

// My 50 most played songs and artists over each range (the page lists the first few, and compares ranges to see
// what's rising): { tracks: { short_term: [...], ... }, artists: { ... } }.
export async function getTop() {
    'use cache'
    try {
        const read = (type, range, limit) => spotify(`/me/top/${type}?limit=${limit}&time_range=${range}`).then((top) => top?.items ?? [])
        const [tracks, artists] = await Promise.all([['tracks', 50], ['artists', 50]].map(([type, limit]) =>
            Promise.all(ranges.map(({ key }) => read(type, key, limit)))))
        cacheLife('hours')
        return {
            tracks: Object.fromEntries(ranges.map(({ key }, i) => [key, tracks[i].map(shape)])),
            artists: Object.fromEntries(ranges.map(({ key }, i) => [key, artists[i].map((artist) => ({
                id: artist.id, name: artist.name, image: picture(artist.images), link: artist.external_urls?.spotify ?? null,
            }))])),
        }
    } catch (error) {
        console.error('Could not read top tracks and artists from Spotify:', error)
        cacheLife('minutes')
        return { tracks: {}, artists: {} }
    }
}

// The most songs read from each playlist; its dialog links to Spotify for the rest.
const perPlaylist = 100

// My public playlists (ones I made, and public ones I follow), each with its first songs. Private playlists are left out.
export async function getPlaylists() {
    'use cache'
    try {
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
        cacheLife('hours')
        return { playlists, profile: me?.external_urls?.spotify ?? null }
    } catch (error) {
        console.error('Could not read playlists from Spotify:', error)
        cacheLife('minutes')
        return { playlists: [], profile: null }
    }
}

// How many songs I've liked each month, from the day each song in Liked Songs was saved, oldest month first, and the
// last 50 I liked, newest first, each with when: { total, months: [{ month: '2025-01', n: 12 }, ...], recent }. Reads the whole list, 50 at a time, a few pages at once.
export async function getLiked() {
    'use cache'
    try {
        const first = await spotify('/me/tracks?limit=50')
        const total = first?.total ?? 0
        const items = [...(first?.items ?? [])]
        const offsets = []
        for (let offset = 50; offset < total; offset += 50) offsets.push(offset)
        for (let i = 0; i < offsets.length; i += 5) {
            const pages = await Promise.all(offsets.slice(i, i + 5).map((offset) => spotify(`/me/tracks?limit=50&offset=${offset}`)))
            for (const page of pages) items.push(...(page?.items ?? []))
        }
        const counts = {}
        for (const { added_at: added } of items) if (added) counts[added.slice(0, 7)] = (counts[added.slice(0, 7)] ?? 0) + 1
        // every month from the first like to now, so a month with none still shows as a gap
        const months = []
        const start = Object.keys(counts).sort()[0]
        if (start) {
            const now = new Date()
            for (let [y, m] = start.split('-').map(Number); y < now.getUTCFullYear() || (y === now.getUTCFullYear() && m <= now.getUTCMonth() + 1); m === 12 ? (y++, m = 1) : m++) {
                const month = `${y}-${String(m).padStart(2, '0')}`
                months.push({ month, n: counts[month] ?? 0 })
            }
        }
        cacheLife('hours')
        const recent = items.slice(0, 50).filter((entry) => entry.track).map(({ track, added_at: liked }) => ({ ...shape(track), id: `${track.id}-liked`, liked }))
        return { total, months, recent }
    } catch (error) {
        console.error('Could not read liked songs from Spotify:', error)
        cacheLife('minutes')
        return { total: 0, months: [], recent: [] }
    }
}
