import { NextResponse } from 'next/server'

// Shared by the one-time Spotify setup routes (connect and callback).
export const state = 'spotify_state'

// What the site may read: now playing, recently played, top tracks and artists, playlists (yours, collaborative
// and followed) and liked songs. Read-only; nothing here can change your account.
export const scopes = [
    'user-read-currently-playing',
    'user-read-recently-played',
    'user-top-read',
    'playlist-read-private',
    'playlist-read-collaborative',
    'user-library-read',
].join(' ')

// The address you actually opened. Next reports 127.0.0.1 as "localhost" in request.url and nextUrl, and Spotify
// only accepts 127.0.0.1, so this reads the Host header instead.
export const host = (request) => request.headers.get('host') ?? request.nextUrl.host

// Must match a Redirect URI in the Spotify app's settings exactly, e.g. http://127.0.0.1:3000/api/spotify/callback
export const redirectUri = (request) => `http://${host(request)}/api/spotify/callback`

// Setup only runs under `npm run dev`; on the live site these routes don't exist.
export const localOnly = () => process.env.NODE_ENV === 'development' ? null : new NextResponse('Not found', { status: 404 })
