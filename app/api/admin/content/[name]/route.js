import { connection, NextResponse } from 'next/server'
import { config, github, sameOrigin, signedIn } from '../../auth'

// The editor reads and saves the JSON files in /content through GitHub, so every save is a commit on the branch
// and the site redeploys with it. Only these files can be touched, and each must keep its overall shape.
const files = {
    books: { label: 'the reading list', shape: Array.isArray },
    journal: { label: 'the journal', shape: Array.isArray },
    projects: { label: 'the projects', shape: Array.isArray },
    home: { label: 'the home page', shape: (data) => data && typeof data === 'object' && !Array.isArray(data) && data.profile && Array.isArray(data.objects) },
    credits: { label: 'the credits', shape: Array.isArray },
    about: { label: 'the About page', shape: (data) => data && typeof data === 'object' && typeof data.intro === 'string' && Array.isArray(data.paragraphs) },
}

const path = (name) => `/repos/${config().repo}/contents/content/${name}.json`
const fail = (status, message) => NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })

export async function GET(request, { params }) {
    await connection()
    const user = signedIn(request)
    if (!user) return fail(401, 'Signed out. Sign in again.')
    const { name } = await params
    if (!files[name]) return fail(404, 'No such file.')

    const response = await github(user.token, `${path(name)}?ref=${encodeURIComponent(config().branch)}`)
    if (!response.ok) return fail(response.status === 401 ? 401 : 502, response.status === 401 ? 'GitHub signed you out. Sign in again.' : 'Couldn’t load it from GitHub.')
    const file = await response.json()
    const data = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'))
    return NextResponse.json({ data, sha: file.sha }, { headers: { 'Cache-Control': 'no-store' } })
}

// Saves the whole file. `sha` is the version it was loaded at, so a save on top of a newer change (from another
// tab, or a push from a computer) is refused instead of quietly undoing it.
export async function PUT(request, { params }) {
    const user = signedIn(request)
    if (!user) return fail(401, 'Signed out. Sign in again.')
    if (!sameOrigin(request)) return fail(403, 'Forbidden.')
    const { name } = await params
    const file = files[name]
    if (!file) return fail(404, 'No such file.')

    const body = await request.json().catch(() => null)
    if (!body || typeof body.sha !== 'string' || !file.shape(body.data)) return fail(400, 'That doesn’t look right, so it wasn’t saved.')
    const text = JSON.stringify(body.data, null, 2) + '\n'
    if (text.length > 1_000_000) return fail(413, 'That’s too long to save.')

    const response = await github(user.token, path(name), {
        method: 'PUT',
        body: JSON.stringify({
            message: `Update ${file.label} from the editor\n\nSaved from the site's /admin page.`,
            content: Buffer.from(text, 'utf8').toString('base64'),
            sha: body.sha,
            branch: config().branch,
        }),
    })
    if (response.status === 409 || response.status === 422) return fail(409, 'This changed somewhere else since you opened it. Reload to get the latest, then make your edit again.')
    if (!response.ok) return fail(response.status === 401 ? 401 : 502, response.status === 401 ? 'GitHub signed you out. Sign in again.' : 'GitHub didn’t take the save. Try again.')
    const saved = await response.json()
    return NextResponse.json({ sha: saved.content.sha, commit: saved.commit?.html_url ?? null })
}
