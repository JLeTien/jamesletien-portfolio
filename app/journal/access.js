import { cookies } from 'next/headers'
import { signedIn } from '../api/admin/auth'

// While the journal is being written, its entries and the working list at /journal/edit are only for me:
// I sign in at /admin (with GitHub) first, and anyone else is told the page doesn't exist.
// On my own computer (`next dev`) it's always open, so I can see my changes without signing in.
// It reads the sign-in cookie, so call it inside a <Suspense> boundary.
export async function canSeeJournal() {
    if (process.env.NODE_ENV === 'development') return true
    return Boolean(signedIn({ cookies: await cookies() }))
}
