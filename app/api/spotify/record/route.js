import { getRecentlyPlayed } from '../../../data/getSpotify'
import { clearOldKeys, keepPlays, keeping } from '../../../data/plays'

// Saves my latest plays (Spotify remembers only the last 50), so the Listening page can count every song I play.
// Called every half hour by a GitHub Action (.github/workflows/record-plays.yml), and once a day by Vercel's cron as
// a backup (vercel.json). Both send the CRON_SECRET environment variable, so no one else can set it off.
export async function GET(request) {
    const secret = process.env.CRON_SECRET
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Not allowed', { status: 401 })
    if (!keeping) return Response.json({ error: 'No database is set up' }, { status: 503 })
    try {
        const plays = await getRecentlyPlayed()
        await clearOldKeys()
        return Response.json({ read: plays.length, kept: await keepPlays(plays) })
    } catch (error) {
        console.error('Could not keep my plays:', error)
        return Response.json({ error: 'Could not keep the plays' }, { status: 500 })
    }
}
