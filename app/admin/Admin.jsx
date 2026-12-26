'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Editor from './Editor'
import { primary } from './buttons'

const errors = {
    setup: 'Sign-in isn’t set up yet: the environment variables listed in app/api/admin/auth.js are missing.',
    expired: 'That sign-in took too long, or started in another tab. Try again.',
    cancelled: 'Sign-in was cancelled.',
    github: 'GitHub didn’t accept the sign-in. Try again.',
    'not-allowed': 'That GitHub account can’t edit this site.',
}

const SignIn = ({ configured, error }) => (
    <div className='max-w-[26rem]'>
        <h1 className='text-[clamp(2rem,1.2rem+2.6vw,3.75rem)] leading-none font-medium tracking-[-0.04em]'>Editor</h1>
        <p className='mt-4 text-[15px] leading-[1.5] text-muted'>Sign in to change the words on this site. Each save is committed to GitHub, and the site updates about a minute later.</p>
        {error && <p role='alert' className='mt-6 rounded-xl bg-white px-4 py-3 text-[13px] leading-[1.45] text-[#b3261e]'>{errors[error] ?? 'Something went wrong. Try again.'}</p>}
        {configured
            ? <a href='/api/admin/login' className={`${primary} mt-8`}>
                <svg viewBox='0 0 16 16' aria-hidden='true' className='size-4' fill='currentColor'>
                    <path d='M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z'/>
                </svg>
                Sign in with GitHub
            </a>
            : !error && <p className='mt-6 text-[13px] leading-[1.45] text-muted'>{errors.setup}</p>}
    </div>
)

const SignOut = () => (
    <form action='/api/admin/logout' method='post'>
        <button type='submit' className='text-[13px] text-muted underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] hover:decoration-blue-600'>Sign out</button>
    </form>
)

// Asks the server who's signed in, then shows the sign-in screen or the editor.
const Admin = () => {
    const [state, setState] = useState(null)
    const [error, setError] = useState(null)
    useEffect(() => {
        const show = (session) => {
            setError(new URLSearchParams(window.location.search).get('error'))
            setState(session)
        }
        fetch('/api/admin/session', { cache: 'no-store' }).then((response) => response.json()).then(show)
            .catch(() => show({ configured: false, login: null }))
    }, [])

    if (!state) return <p className='text-[15px] text-muted'>Loading…</p>
    if (!state.login) return <SignIn configured={state.configured} error={error}/>
    return (
        <>
            <div className='mb-8 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2'>
                <h1 className='text-[clamp(2rem,1.2rem+2.6vw,3.75rem)] leading-none font-medium tracking-[-0.04em]'>Editor</h1>
                <p className='flex items-baseline gap-4 text-[13px] text-muted'>Signed in as {state.login} <Link href='/journal/edit' className='underline decoration-transparent decoration-2 underline-offset-4 transition-colors hover:text-ink hover:decoration-blue-600'>Private journal</Link> <SignOut/></p>
            </div>
            <Editor/>
        </>
    )
}

export default Admin
