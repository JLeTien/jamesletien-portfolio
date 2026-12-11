import { contact, profile } from '@/app/data/home'

const Footer = () => {
    return (
        <footer className='py-12'>
            <div className='flex justify-between gap-6 px-[clamp(16px,5.5vw,88px)] text-[13px] leading-[1.45]'>
                <div>
                    <p className='mb-10 text-xl leading-tight font-medium tracking-[-0.01em]'>Get in touch</p>
                    <a href={`mailto:${profile.email}`} className='block hover:underline underline-offset-[3px]'>{profile.email}</a>
                    <p>{profile.location}</p>
                </div>

                <div className='text-right'>
                    {contact.map(({ href, label }) => (
                        <a key={label} href={href} className='block hover:underline underline-offset-[3px]'
                        {...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{label}</a>
                    ))}
                </div>
            </div>
        </footer>
    )
}

export default Footer
