import { NextResponse } from 'next/server'
import { config, configured, cookieOptions, github, matches, newSession, sameLogin, session, state } from '../auth'

// GitHub sends you back here after signing in. Only the account named in ADMIN_GITHUB_LOGIN gets a session.
export async function GET(request) {
    const back = (error) => {
        const response = NextResponse.redirect(new URL(error ? `/admin?error=${error}` : '/admin', request.url))
        response.cookies.delete(state)
        return response
    }
    if (!configured()) return back('setup')

    const params = request.nextUrl.searchParams
    if (!matches(params.get('state'), request.cookies.get(state)?.value)) return back('expired')
    if (!params.get('code')) return back('cancelled')

    const exchange = await fetch(`${config().web}/login/oauth/access_token`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
            client_id: config().clientId,
            client_secret: config().clientSecret,
            code: params.get('code'),
            redirect_uri: new URL('/api/admin/callback', request.url).toString(),
        }),
        cache: 'no-store',
    }).then((response) => response.json()).catch(() => ({}))
    if (!exchange.access_token) return back('github')

    const user = await github(exchange.access_token, '/user').then((response) => response.ok ? response.json() : null).catch(() => null)
    if (!sameLogin(user?.login, config().login)) return back('not-allowed')

    const response = back(null)
    response.cookies.set(session, newSession(user.login, exchange.access_token), cookieOptions(request))
    return response
}
