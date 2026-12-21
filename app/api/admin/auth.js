import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto'

// Signing in to the editor at /admin, with GitHub. It's set up with these environment variables (on Vercel, and in
// .env.local to try it on your computer):
//   GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET   from the GitHub OAuth app the editor signs in through
//   ADMIN_SECRET                             any long random string; it locks the sign-in cookie
//   ADMIN_GITHUB_LOGIN                       the one GitHub username allowed in (e.g. JLeTien)
//   GITHUB_REPO                              optional, the repo edits are saved to (default JLeTien/jamesletien-portfolio)
//   GITHUB_BRANCH                            optional, the branch they're saved to (default main)
//   GITHUB_URL, GITHUB_API_URL               optional, only to point at a stand-in GitHub when testing
// Once you're in, edits are saved as commits made with your own GitHub account, so only someone who could push
// to the repo anyway can change the site.

export const session = 'admin_session'
export const state = 'admin_state'
const days = 30

export const config = () => ({
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    secret: process.env.ADMIN_SECRET,
    login: process.env.ADMIN_GITHUB_LOGIN,
    repo: process.env.GITHUB_REPO || 'JLeTien/jamesletien-portfolio',
    branch: process.env.GITHUB_BRANCH || 'main',
    web: process.env.GITHUB_URL || 'https://github.com',
    api: process.env.GITHUB_API_URL || 'https://api.github.com',
})

export const configured = () => {
    const { clientId, clientSecret, secret, login } = config()
    return Boolean(clientId && clientSecret && login && secret && secret.length >= 32)
}

export const sameLogin = (a, b) => Boolean(a && b) && a.toLowerCase() === b.toLowerCase()

// The cookie holds your GitHub login and access token, encrypted (AES-256-GCM) so it can't be read or changed.
const key = () => createHash('sha256').update(config().secret).digest()

export const seal = (value) => {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key(), iv)
    const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

export const unseal = (sealed) => {
    try {
        const raw = Buffer.from(sealed, 'base64url')
        const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12))
        decipher.setAuthTag(raw.subarray(12, 28))
        return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8'))
    } catch {
        return null
    }
}

export const cookieOptions = (request, maxAge = days * 24 * 60 * 60) => ({
    httpOnly: true,
    secure: request.nextUrl.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge,
})

export const newSession = (login, token) => seal({ login, token, expires: Date.now() + days * 24 * 60 * 60 * 1000 })

// The signed-in user for this request, or null. Checks the login again, so changing ADMIN_GITHUB_LOGIN signs others out.
export const signedIn = (request) => {
    if (!configured()) return null
    const value = request.cookies.get(session)?.value
    const opened = value && unseal(value)
    if (!opened || opened.expires < Date.now() || !sameLogin(opened.login, config().login)) return null
    return opened
}

export const matches = (a, b) => {
    const [x, y] = [Buffer.from(a ?? ''), Buffer.from(b ?? '')]
    return x.length > 0 && x.length === y.length && timingSafeEqual(x, y)
}

// Changes must come from this site's own pages, not a form on some other site.
export const sameOrigin = (request) => request.headers.get('origin') === request.nextUrl.origin

export const github = (token, path, init = {}) => fetch(`${config().api}${path}`, {
    ...init,
    headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'portfolio-editor',
        ...init.headers,
    },
    cache: 'no-store',
})
