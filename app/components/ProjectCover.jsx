import Image from 'next/image'
import CoverVideo from './CoverVideo'

// A project's cover: a still image, or a short silent loop when `src` is an .mp4 (with a still of its first frame
// beside it, named like the video plus -poster.jpg, shown until the loop loads).
// Stills are served at quality 90, and `sizes` says how wide the cover shows so the right resolution is fetched.
// `eager` loads it straight away rather than when it nears the screen, for a cover at the top of the page.
// `wip` blurs it out under a "Work in progress" label, for a project that isn't ready to show yet.
const ProjectCover = ({ src, alt = '', width, height, sizes, eager = false, wip = false, className }) => {
    const media = src.endsWith('.mp4')
        ? <CoverVideo src={src} poster={src.replace(/\.mp4$/, '-poster.jpg')} eager={eager} aria-label={alt || undefined} className={className}/>
        : <Image src={src} alt={alt} width={width} height={height} sizes={sizes} quality={90} loading={eager ? 'eager' : undefined} className={className}/>
    if (!wip) return media
    return (
        <span className='relative block overflow-hidden rounded-sm'>
            {/* scaled up a touch so the blur's soft edge stays outside the frame */}
            <span aria-hidden='true' className='block scale-125 blur-xl'>{media}</span>
            <span className='absolute inset-0 grid place-items-center bg-white/20'>
                <span className='rounded-full bg-white/90 px-3.5 py-1.5 text-[13px] font-medium text-ink'>Work in progress</span>
            </span>
        </span>
    )
}

export default ProjectCover
