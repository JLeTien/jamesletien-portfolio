import { refresh, refreshOld, spotifyBlockedUntil } from '../../../data/getSpotify'
import { keeping, keptRecent, keptTotals } from '../../../data/plays'

// Saves my latest plays (Spotify remembers only the last 50), so the Listening page can count every song I play.
// The page saves them too whenever it reads recent plays afresh; this makes sure it happens even when no one visits.
// It also saves a fresh copy of the rest the page shows (top songs, playlists, liked songs) twice a day, for the page
// to fall back on whenever Spotify can't be reached.
// Called every 20 minutes by a GitHub Action (.github/workflows/record-plays.yml), and once a day by Vercel's cron as
// a backup (vercel.json). Both send the CRON_SECRET environment variable, so no one else can set it off.
// `?now=playlists` (or top, liked, several with commas) reads those afresh straight away, however recent the saved
// copy: for when I've changed something on Spotify, like making a playlist private, and want the page to catch up.
export async function GET(request) {
    const secret = process.env.CRON_SECRET
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Not allowed', { status: 401 })
    if (!keeping) return Response.json({ error: 'No database is set up' }, { status: 503 })
    // when Spotify has asked to wait, say until when without asking it again (and without failing the job)
    const until = await spotifyBlockedUntil()
    // meanwhile the page shows the plays kept, so say how many it has to show
    if (until) {
        const shown = await keptRecent().then((plays) => plays.length, (error) => `none: ${error.message}`)
        return Response.json({ waiting: `Spotify asked to wait until ${new Date(until).toISOString()}`, shown })
    }
    try {
        const { data: plays, kept } = await refresh('recent')
        // and twice a day, the rest the page shows, so a recent copy of it is always saved
        const lists = ['top', 'playlists', 'liked']
        const now = new URL(request.url).searchParams.get('now')?.split(',').filter((name) => lists.includes(name)) ?? []
        const asked = {}
        for (const name of now) asked[name] = await refresh(name).then(({ saved }) => (saved ? 'saved' : 'read, not saved'), (error) => error.message)
        const saved = await refreshOld(lists.filter((name) => !now.includes(name)), 12 * 60 * 60 * 1000)
        // and how much is kept now, to see at a glance that it's counting
        const totals = await keptTotals().catch((error) => `unknown: ${error.message}`)
        return Response.json({ read: plays.length, kept, saved, totals, ...(now.length && { now: asked }) })
    } catch (error) {
        console.error('Could not keep my plays:', error)
        return Response.json({ error: 'Could not keep the plays' }, { status: 500 })
    }
}
