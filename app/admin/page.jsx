import Admin from './Admin'

export const metadata = {
    title: 'Editor | james le tien',
    robots: { index: false, follow: false },
}

// The editor for the site's words. Sign-in and saving go through /api/admin; see app/api/admin/auth.js.
export default function AdminPage() {
    return (
        <main className='px-[clamp(16px,5.5vw,88px)] pt-[14vh] pb-24 min-[900px]:pt-[11vh]'>
            <Admin/>
        </main>
    )
}
