import { getNowPlaying } from '../../../data/getSpotify'

// What I'm playing on Spotify right now, for the Listening page to check every half minute.
// The answer is cached for 20 seconds, so visitors never reach Spotify more often than that.
export async function GET() {
    return Response.json(await getNowPlaying())
}
