import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { config, github, sameOrigin, signedIn } from '../auth'

// Adds a photo to /public/uploads through GitHub and returns the path to put in a cover field. The editor shrinks
// photos to a JPEG of at most 1600px before sending them, which keeps them well under Vercel's request size limit.
const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const limit = 4 * 1024 * 1024

const slug = (text) => text.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 48) || 'image'

export async function POST(request) {
    const user = signedIn(request)
    if (!user) return NextResponse.json({ error: 'Signed out. Sign in again.' }, { status: 401 })
    if (!sameOrigin(request)) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })

    const form = await request.formData().catch(() => null)
    const image = form?.get('image')
    if (!image || typeof image === 'string' || !types[image.type]) return NextResponse.json({ error: 'Choose a JPEG, PNG or WebP photo.' }, { status: 400 })
    if (image.size > limit) return NextResponse.json({ error: 'That photo is too big.' }, { status: 413 })

    const name = `${slug(String(form.get('name') ?? ''))}-${randomBytes(3).toString('hex')}.${types[image.type]}`
    const response = await github(user.token, `/repos/${config().repo}/contents/public/uploads/${name}`, {
        method: 'PUT',
        body: JSON.stringify({
            message: `Add a photo from the editor\n\nUploaded from the site's /admin page as ${name}.`,
            content: Buffer.from(await image.arrayBuffer()).toString('base64'),
            branch: config().branch,
        }),
    })
    if (!response.ok) return NextResponse.json({ error: 'GitHub didn’t take the photo. Try again.' }, { status: 502 })
    return NextResponse.json({ path: `/uploads/${name}` })
}
