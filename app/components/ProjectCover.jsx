import Image from 'next/image'

// A project's cover: a still image, or a short silent loop when `src` is an .mp4.
// Stills are served at quality 90, and `sizes` says how wide the cover shows so the right resolution is fetched.
// `eager` loads it straight away rather than when it nears the screen, for a cover at the top of the page.
const ProjectCover = ({ src, alt = '', width, height, sizes, eager = false, className }) => {
    if (src.endsWith('.mp4')) {
        return <video src={src} aria-label={alt || undefined} autoPlay muted loop playsInline preload='metadata' className={className}/>
    }
    return <Image src={src} alt={alt} width={width} height={height} sizes={sizes} quality={90} loading={eager ? 'eager' : undefined} className={className}/>
}

export default ProjectCover
