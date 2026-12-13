'use client'

import { useEffect, useRef } from 'react'

// The rock above the footer. Three.js only loads once the footer is close to scrolling into view.
const MossRock = () => {
    const canvas = useRef(null)

    useEffect(() => {
        let cleanup = () => {}
        let cancelled = false
        const observer = new IntersectionObserver(async ([entry]) => {
            if (!entry.isIntersecting) return
            observer.disconnect()
            const { createMossRock } = await import('./mossRockScene')
            if (!cancelled) cleanup = createMossRock(canvas.current)
        }, { rootMargin: '400px' })
        observer.observe(canvas.current)
        return () => {
            cancelled = true
            observer.disconnect()
            cleanup()
        }
    }, [])

    return <canvas ref={canvas} aria-hidden='true' className='block h-[clamp(300px,38vw,540px)] w-full touch-pan-y'/>
}

export default MossRock
