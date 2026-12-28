import Link from 'next/link'

const link = 'tap underline decoration-transparent decoration-2 underline-offset-4 transition-[color,text-decoration-color] duration-200 hover:text-ink hover:decoration-blue-600'

// Somewhere to go instead, in the order the site's pages are usually visited.
const pages = [
    { href: '/', label: 'Home' },
    { href: '/projects', label: 'Projects' },
    { href: '/journal', label: 'Journal' },
    { href: '/about', label: 'About' },
    { href: '/films', label: 'Films' },
    { href: '/reading', label: 'Reading' },
    { href: '/listening', label: 'Listening' },
]

// The site's main pages in a row, for the "page not found" and "something went wrong" pages.
const OtherPages = ({ label = 'Try one of these instead' }) => (
    <nav aria-label='Pages'>
        <p className='mb-4 text-[13px] leading-[1.4] text-muted'>{label}</p>
        <ul className='flex flex-wrap gap-x-[clamp(18px,2vw,28px)] gap-y-2 pointer-coarse:gap-y-3 text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em] text-muted'>
            {pages.map(({ href, label }) => (
                <li key={href}><Link href={href} className={link}>{label}</Link></li>
            ))}
        </ul>
    </nav>
)

export default OtherPages
