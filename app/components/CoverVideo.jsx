'use client'
import { useEffect, useRef, useState } from 'react'

// A cover's short silent loop. Unless `eager`, it waits to download until it comes near the screen (the asciify loop
// is about 4 MB), showing `poster`, a still of its first frame, until then.
const CoverVideo = ({ src, poster, eager = false, ...props }) => {
    const ref = useRef(null)
    const [near, setNear] = useState(eager)
    useEffect(() => {
        if (near) return
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { setNear(true); io.disconnect() }
        }, { rootMargin: '300px' })
        io.observe(ref.current)
        return () => io.disconnect()
    }, [near])
    useEffect(() => { if (near && !eager) ref.current?.play().catch(() => {}) }, [near, eager])
    return <video ref={ref} src={near ? src : undefined} poster={poster} autoPlay muted loop playsInline preload={near ? 'auto' : 'none'} {...props}/>
}

export default CoverVideo
