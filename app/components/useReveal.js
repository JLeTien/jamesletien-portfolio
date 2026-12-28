import { useEffect, useRef } from 'react'

// Fades each child of the returned ref up as it scrolls into view; children that arrive together follow one another.
// Give each child the `reveal` classes so it starts hidden.
// Next keeps a page you've left alive in the background and shows it again when you come back, so leaving hides the
// children again: coming back replays the reveal rather than showing everything already in place.
export const useReveal = () => {
    const ref = useRef(null)
    useEffect(() => {
        const items = [...ref.current.children]
        const observer = new IntersectionObserver((entries) => {
            entries.filter((entry) => entry.isIntersecting).forEach((entry, i) => {
                entry.target.style.transitionDelay = `${i * 70}ms`
                entry.target.dataset.shown = ''
                observer.unobserve(entry.target)
            })
        }, { rootMargin: '0px 0px -8% 0px' })
        for (const item of items) observer.observe(item)
        return () => {
            observer.disconnect()
            for (const item of items) {
                delete item.dataset.shown
                item.style.transitionDelay = ''
            }
        }
    }, [])
    return ref
}

export const reveal = `translate-y-4 opacity-0 transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]
data-[shown]:translate-y-0 data-[shown]:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none`
