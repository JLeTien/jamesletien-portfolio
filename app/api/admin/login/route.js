import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { config, configured, cookieOptions, state } from '../auth'

// Sends you to GitHub to sign in. `public_repo` lets the editor save to the (public) site repo as you.
export async function GET(request) {
    if (!configured()) return NextResponse.redirect(new URL('/admin?error=setup', request.url))
    const nonce = randomBytes(24).toString('base64url')
    const authorize = new URL('/login/oauth/authorize', config().web)
    authorize.search = new URLSearchParams({
        client_id: config().clientId,
        redirect_uri: new URL('/api/admin/callback', request.url).toString(),
        scope: 'public_repo',
        state: nonce,
        allow_signup: 'false',
    })
    const response = NextResponse.redirect(authorize)
    response.cookies.set(state, nonce, cookieOptions(request, 10 * 60))
    return response
}
