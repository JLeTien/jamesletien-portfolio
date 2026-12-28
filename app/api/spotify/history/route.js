import { exportPlays, keeping } from '../../../data/plays'

// Everything kept about my listening (plays.js), as JSON, for using the numbers elsewhere: songs and time each day,
// over all time, by hour, and for each song, artist and album. Add ?plays=1 for every play as well.
// Private: it needs the CRON_SECRET environment variable, as the record job does, e.g.
//   curl -H "Authorization: Bearer $CRON_SECRET" https://www.jletien.studio/api/spotify/history > listening.json
export async function GET(request) {
    const secret = process.env.CRON_SECRET
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Not allowed', { status: 401 })
    if (!keeping) return Response.json({ error: 'No database is set up' }, { status: 503 })
    try {
        const withPlays = new URL(request.url).searchParams.get('plays') === '1'
        return Response.json(await exportPlays({ withPlays }), { headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
        console.error('Could not read the plays kept:', error)
        return Response.json({ error: 'Could not read the plays kept' }, { status: 500 })
    }
}
