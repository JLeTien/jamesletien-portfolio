import Link from 'next/link'
import { contact, profile } from '@/app/data/home'

const Footer = () => {
    return (
        // tighter on phones, so the bottom of the screen isn't left empty; the full room on wider screens
        <footer className='pt-8 pb-5 sm:py-12'>
            <div className='flex justify-between gap-6 px-[clamp(16px,5.5vw,88px)] text-[13px] leading-[1.45]'>
                <div>
                    <p className='mb-5 text-xl leading-tight font-medium tracking-[-0.01em] sm:mb-10'>Get in touch</p>
                    <a href={`mailto:${profile.email}`} className='block underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600 pointer-coarse:py-[5px]'>{profile.email}</a>
                    <p>{profile.location}</p>
                    {/* where the site's data comes from */}
                    <Link href='/credits' className='tap mt-4 inline-block text-muted sm:mt-6 underline decoration-transparent decoration-2 underline-offset-4 transition-[color,text-decoration-color] duration-200 hover:text-ink hover:decoration-blue-600'>Credits</Link>
                </div>

                <div className='text-right'>
                    {contact.map(({ href, label }) => (
                        <a key={label} href={href} className='block underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600 pointer-coarse:py-[5px]'
                        {...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{label}</a>
                    ))}
                </div>
            </div>
        </footer>
    )
}

export default Footer
