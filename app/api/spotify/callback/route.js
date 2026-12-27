import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { localOnly, redirectUri, state } from '../setup'

const page = (title, body, status = 200) => {
    const response = new NextResponse(
        `<!DOCTYPE html><meta charset="utf-8"><title>${title}</title>`
        + `<body style="font:16px/1.5 system-ui;max-width:36rem;margin:4rem auto;padding:0 1rem">`
        + `<h1 style="font-size:1.4rem">${title}</h1>${body}</body>`,
        { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    )
    response.cookies.delete(state)
    return response
}

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Puts SPOTIFY_REFRESH_TOKEN in .env.local, replacing the line if it's already there.
const saveToken = async (token) => {
    const file = path.join(process.cwd(), '.env.local')
    const current = await readFile(file, 'utf8').catch(() => '')
    const line = `SPOTIFY_REFRESH_TOKEN=${token}`
    const next = /^SPOTIFY_REFRESH_TOKEN=.*$/m.test(current)
        ? current.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line)
        : `${current.replace(/\n?$/, '\n')}${line}\n`
    await writeFile(file, next)
}

// Spotify sends you back here after you approve. Swaps the code for a refresh token and saves it to .env.local.
export async function GET(request) {
    const blocked = localOnly(request)
    if (blocked) return blocked

    const params = request.nextUrl.searchParams
    if (params.get('error')) return page('Spotify not connected', `<p>Spotify said: ${escape(params.get('error'))}.</p>`, 400)
    const expected = request.cookies.get(state)?.value
    if (!expected || params.get('state') !== expected) {
        return page('Link expired', '<p>Start again from <a href="/api/spotify/connect">/api/spotify/connect</a>.</p>', 400)
    }

    const basic = Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString('base64')
    const exchange = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', code: params.get('code') ?? '', redirect_uri: redirectUri(request) }),
        cache: 'no-store',
    }).then((response) => response.json()).catch(() => ({}))
    if (!exchange.refresh_token) {
        const reason = exchange.error_description || exchange.error || 'no response'
        return page('Spotify not connected', `<p>Getting the token failed: ${escape(reason)}.</p>`
            + '<p>Check the Client ID and Secret in .env.local, and that the app\'s Redirect URIs include '
            + `<code>${escape(redirectUri(request))}</code>.</p>`, 400)
    }

    await saveToken(exchange.refresh_token)

    // A quick read to show it works: the last song you played.
    const recent = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1', {
        headers: { Authorization: `Bearer ${exchange.access_token}` },
        cache: 'no-store',
    }).catch(() => null)
    const track = recent?.ok ? (await recent.json()).items?.[0]?.track : null
    const check = track
        ? `<p>Last played: <strong>${escape(track.name)}</strong> by ${escape(track.artists.map((a) => a.name).join(', '))}.</p>`
        : `<p>The token was saved, but reading your listening failed${recent ? ` (Spotify answered ${recent.status})` : ''}. `
            + 'The app owner needs Spotify Premium, and your account must be added under User Management in the app.</p>'

    return page('Spotify connected', '<p>The refresh token is saved in <code>.env.local</code> as SPOTIFY_REFRESH_TOKEN.</p>'
        + check
        + '<p>For the live site, copy that same line into the project\'s Environment Variables on Vercel.</p>')
}
