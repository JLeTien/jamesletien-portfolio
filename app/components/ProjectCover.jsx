import Image from 'next/image'

// A project's cover: a still image, or a short silent loop when `src` is an .mp4.
const ProjectCover = ({ src, alt = '', width, height, className }) => {
    if (src.endsWith('.mp4')) {
        return <video src={src} aria-label={alt || undefined} autoPlay muted loop playsInline preload='metadata' className={className}/>
    }
    return <Image src={src} alt={alt} width={width} height={height} className={className}/>
}

export default ProjectCover
