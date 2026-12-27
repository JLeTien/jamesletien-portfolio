import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { host, localOnly, redirectUri, scopes, state } from '../setup'

// One-time setup, on your computer only: open http://127.0.0.1:3000/api/spotify/connect while `npm run dev` runs.
// It sends you to Spotify to approve the site reading your listening, then /api/spotify/callback saves the refresh
// token to .env.local. Spotify won't send you back to "localhost", so this moves you to 127.0.0.1 first.
export async function GET(request) {
    const blocked = localOnly(request)
    if (blocked) return blocked
    if (host(request).startsWith('localhost')) {
        return NextResponse.redirect(`http://${host(request).replace('localhost', '127.0.0.1')}/api/spotify/connect`)
    }
    if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) {
        return new NextResponse('Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env.local first.', { status: 500 })
    }

    const nonce = randomBytes(24).toString('base64url')
    const authorize = new URL('https://accounts.spotify.com/authorize')
    authorize.search = new URLSearchParams({
        client_id: process.env.SPOTIFY_CLIENT_ID,
        response_type: 'code',
        redirect_uri: redirectUri(request),
        scope: scopes,
        state: nonce,
    })
    const response = NextResponse.redirect(authorize)
    response.cookies.set(state, nonce, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 10 * 60 })
    return response
}
