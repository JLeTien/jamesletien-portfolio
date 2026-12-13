import { contact, profile } from '@/app/data/home'
import MossRock from './MossRock'

const Footer = () => {
    return (
        <footer className='pb-12'>
            <MossRock/>
            <div className='flex justify-between gap-6 px-[clamp(16px,5.5vw,88px)] text-[13px] leading-[1.45]'>
                <div>
                    <p className='mb-10 text-xl leading-tight font-medium tracking-[-0.01em]'>Get in touch</p>
                    <a href={`mailto:${profile.email}`} className='block underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600'>{profile.email}</a>
                    <p>{profile.location}</p>
                </div>

                <div className='text-right'>
                    {contact.map(({ href, label }) => (
                        <a key={label} href={href} className='block underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600'
                        {...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{label}</a>
                    ))}
                </div>
            </div>
        </footer>
    )
}

export default Footer
