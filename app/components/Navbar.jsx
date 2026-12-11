import Link from 'next/link'

const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/skills', label: 'Skills' },
    { href: '/info', label: 'Info' },
]

const Navbar = () => {
    return (
        <nav className='sticky top-0 z-50 h-[38px] bg-ground pt-5 pl-2.5 pr-3 text-[13px] font-medium leading-[1.4] text-ink whitespace-nowrap'>
            <div className='relative'>
                <Link href='/' className='absolute left-0 top-0 font-Inter font-bold'>James Le Tien</Link>

                <ul className='absolute left-1/2 top-0 flex items-center gap-[18px] py-[3px]'>
                    {navLinks.map(({ href, label }) => (
                        <li key={href}>
                            <Link className='font-Inter text-muted underline decoration-transparent decoration-2 underline-offset-4 transition-colors hover:text-ink hover:decoration-blue-600'
                            href={href}>{label}</Link>
                        </li>
                    ))}
                </ul>
            </div>
        </nav>
    )
}

export default Navbar
