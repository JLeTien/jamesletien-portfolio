import { useEffect, useRef, useState } from 'react'

// Holds the window on the first part of a page (`first`) and moves to the second (`second`) only when you mean it.
// On wide screens (900px and up) and only while the page is open:
// - Scrolling in the first part goes no further than its bottom. Keep pushing (about `force` px of scroll in one go)
//   and the window glides to the start of the second part. If the first part is taller than the window, you scroll
//   through it as usual until its bottom is in view; it holds from there.
// - At the start of the second part, pushing up the same way glides back to the top; inside it, you scroll as usual,
//   and scrolling up stops at its start rather than running on into the first part.
// - Page Down, Space and the down arrow go to where the first part holds, and from there on to the second; Page Up,
//   Shift-Space and the up arrow a push up from the start of the second part.
// - A scroll inside something that scrolls on its own (marked data-own-scroll), inside an open dialog or already
//   handled by something on the page is left alone.
// Both parts are made at least as tall as the window. Returns how far along a push is (0 to 1, for a hint on
// screen) and whether the window is holding on the first part.
export const useSectionLock = (first, second, { force = 40, wide = '(min-width: 900px)' } = {}) => {
    const [push, setPush] = useState(0)
    const [holding, setHolding] = useState(false)
    const state = useRef({ sum: 0, last: 0, lockUntil: 0, glideEnd: 0, frame: 0 })

    useEffect(() => {
        const media = window.matchMedia(wide)
        const moving = state.current
        const smooth = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const nav = () => document.querySelector('body > nav')?.getBoundingClientRect().height ?? 0

        // Where things are, in the window's own scroll units: `hold` is as far as the first part goes, `start` is where
        // the second part begins (just under the sticky navbar).
        const where = () => {
            const y = window.scrollY
            const top = second.current ? second.current.getBoundingClientRect().top + y : Infinity
            const start = Math.max(0, top - nav())
            const hold = Math.max(0, Math.min(start, top - window.innerHeight))
            return { y, hold, start }
        }

        // The move between parts: our own easing (slow out, slow in) rather than the browser's quicker smooth scroll,
        // a little longer for a longer way. Scrolling is held off until it has landed.
        const glide = (top) => {
            const s = state.current
            s.sum = 0
            setPush(0)
            cancelAnimationFrame(s.frame)
            const from = window.scrollY
            const way = top - from
            const t0 = performance.now()
            const duration = smooth() && Math.abs(way) > 2 ? Math.min(1100, 650 + Math.abs(way) * 0.35) : 0
            s.glideEnd = t0 + duration
            s.lockUntil = s.glideEnd + 250
            if (!duration) return window.scrollTo({ top, behavior: 'instant' })
            const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
            const step = (now) => {
                const t = Math.min(1, (now - t0) / duration)
                window.scrollTo({ top: from + way * ease(t), behavior: 'instant' })
                if (t < 1) s.frame = requestAnimationFrame(step)
            }
            s.frame = requestAnimationFrame(step)
        }

        // Pushes add up while they keep coming (a trackpad sends many small ones); a pause of a quarter second starts over.
        const add = (dy) => {
            const s = state.current
            const now = performance.now()
            if (now - s.last > 250 || Math.sign(dy) !== Math.sign(s.sum)) s.sum = 0
            s.last = now
            s.sum += dy
            setPush(Math.min(1, Math.abs(s.sum) / force))
            return Math.abs(s.sum) >= force
        }

        // Each part is at least a window tall (less the navbar), so the second stays out of sight until you move on and
        // then fills the window. Set here rather than in CSS: the site is zoomed to 90% on wide screens, and this works
        // in the page's own units.
        const size = () => {
            const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1
            const height = media.matches ? `${(window.innerHeight - nav()) / zoom}px` : ''
            for (const part of [first.current, second.current]) if (part) part.style.minHeight = height
        }

        const update = () => {
            size()
            if (!media.matches || !first.current || !second.current) return setHolding(false)
            const { y, hold, start } = where()
            setHolding(y >= hold - 1 && y < start - 1)
        }

        const onWheel = (event) => {
            if (!media.matches || !second.current || event.ctrlKey || event.defaultPrevented) return
            if (event.target.closest?.('[data-own-scroll], dialog[open]')) return
            const s = state.current
            const now = performance.now()
            // after a glide, the rest of the same flick (a trackpad keeps sending) is swallowed until it stops
            if (now < s.lockUntil) {
                event.preventDefault()
                if (now - s.last < 120) s.lockUntil = Math.max(s.glideEnd, Math.min(now + 300, s.lockUntil + 120))
                s.last = now
                return
            }
            const dy = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
            const { y, hold, start } = where()
            if (dy > 0) {
                if (y < hold - 1) {
                    // still on the way through a first part taller than the window: scroll, but stop at its bottom
                    if (y + dy > hold) { event.preventDefault(); window.scrollTo({ top: hold, behavior: 'auto' }) }
                } else if (y < start - 1) {
                    event.preventDefault()
                    if (add(dy)) glide(start)
                }
            } else if (dy < 0) {
                if (y > start + 1) {
                    // inside the second part: scroll up, but stop at its start
                    if (y + dy < start) { event.preventDefault(); window.scrollTo({ top: start, behavior: 'auto' }) }
                } else if (y >= start - 1) {
                    event.preventDefault()
                    if (add(dy)) glide(0)
                }
            }
        }

        const onKey = (event) => {
            if (!media.matches || !second.current || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
            if (event.target.closest?.('input, textarea, select, button, a, [contenteditable], [data-own-scroll], dialog[open]')) return
            const down = event.key === 'PageDown' || event.key === 'ArrowDown' || (event.key === ' ' && !event.shiftKey)
            const up = event.key === 'PageUp' || event.key === 'ArrowUp' || (event.key === ' ' && event.shiftKey)
            if (performance.now() < state.current.glideEnd) return event.preventDefault()
            const { y, hold, start } = where()
            if (down && y < hold - 1) { event.preventDefault(); window.scrollTo({ top: hold, behavior: smooth() ? 'smooth' : 'auto' }) }
            else if (down && y < start - 1) { event.preventDefault(); glide(start) }
            if (up && Math.abs(y - start) <= 1) { event.preventDefault(); glide(0) }
        }

        update()
        window.addEventListener('wheel', onWheel, { passive: false })
        window.addEventListener('keydown', onKey)
        window.addEventListener('scroll', update, { passive: true })
        window.addEventListener('resize', update)
        media.addEventListener('change', update)
        return () => {
            window.removeEventListener('wheel', onWheel)
            window.removeEventListener('keydown', onKey)
            window.removeEventListener('scroll', update)
            window.removeEventListener('resize', update)
            media.removeEventListener('change', update)
            cancelAnimationFrame(moving.frame)
        }
    }, [first, second, force, wide])

    // a push that stops short fades back out
    useEffect(() => {
        if (push === 0) return
        const timer = setTimeout(() => setPush(0), 400)
        return () => clearTimeout(timer)
    }, [push])

    return { push, holding }
}
