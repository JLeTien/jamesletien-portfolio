import { profile } from '@/app/data/home'

const Placard = () => {
    return (
        <a href={profile.resume} target='_blank' rel='noopener noreferrer' className='group grid gap-0.5 text-[13px] leading-[1.45]'>
            <span className='text-[15px] font-medium tracking-[-0.01em]'>{profile.name}</span>
            <span>{profile.role}, <span className='block'>{profile.location}</span></span>
            <span className='text-muted'>{profile.current}</span>
            <span className='mt-[18px] justify-self-start underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 group-hover:decoration-blue-600'>
                Résumé, one page <span aria-hidden='true' className='inline-block transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5'>↗</span>
            </span>
        </a>
    )
}

export default Placard
