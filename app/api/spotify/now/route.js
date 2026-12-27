import { getNowPlaying } from '../../../data/getSpotify'

// What I'm playing on Spotify right now, for the Listening page to check every half minute.
// The answer is saved in Redis for 20 seconds (see getNowPlaying), so visitors never reach Spotify more often than that.
export async function GET() {
    return Response.json(await getNowPlaying())
}
