import { connection, NextResponse } from 'next/server'
import { config, configured, signedIn } from '../auth'

// Tells the editor page whether sign-in is set up, and who's signed in. It's answered fresh on every request,
// never built ahead of time (without `connection()` it would be, whenever sign-in isn't set up at build time).
export async function GET(request) {
    await connection()
    const user = signedIn(request)
    return NextResponse.json(
        { configured: configured(), login: user?.login ?? null, repo: config().repo, branch: config().branch },
        { headers: { 'Cache-Control': 'no-store' } },
    )
}
