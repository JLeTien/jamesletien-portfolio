import { NextResponse } from 'next/server'
import { sameOrigin, session } from '../auth'

export async function POST(request) {
    if (!sameOrigin(request)) return new NextResponse('Forbidden', { status: 403 })
    const response = NextResponse.redirect(new URL('/admin', request.url), 303)
    response.cookies.delete(session)
    return response
}
