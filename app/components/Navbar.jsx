import Link from 'next/link'

const navLinks = [
    { href: '/projects', label: 'Projects' },
    { href: '/journal', label: 'Journal' },
    { href: '/about', label: 'About' },
]

const Navbar = () => {
    return (
        <nav style={{ viewTransitionName: 'site-nav' }} className='sticky top-0 z-50 h-[60px] bg-ground px-5 pt-7 text-[13px] min-[900px]:px-8 font-medium leading-[1.4] text-ink whitespace-nowrap'>
            <div className='relative'>
                <Link href='/' className='tap absolute left-0 top-0 font-Inter font-bold'>James Le Tien</Link>

                {/* right-aligned on phones so the links never run off narrow screens */}
                <ul className='absolute right-0 top-0 flex items-center gap-[18px] py-[3px] min-[900px]:left-1/2 min-[900px]:right-auto'>
                    {navLinks.map(({ href, label }) => (
                        <li key={href}>
                            <Link className='tap font-Inter text-muted underline decoration-transparent decoration-2 underline-offset-4 transition-colors hover:text-ink hover:decoration-blue-600'
                            href={href}>{label}</Link>
                        </li>
                    ))}
                </ul>
            </div>
        </nav>
    )
}

export default Navbar
