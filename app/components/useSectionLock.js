import { useEffect, useRef, useState } from 'react'

// Holds the window on each part of a page in turn (`parts`, refs to the sections, top to bottom) and moves on to the
// next only when you mean it. On wide screens (900px and up) and only while the page is open:
// - Scrolling down in a part goes no further than its bottom. Keep pushing (about `force` px of scroll in one go,
//   a short flick) and the window glides to the start of the next part. After a glide, the rest of that flick (a
//   trackpad keeps sending it, fading) is ignored, but a fresh swipe, coming in stronger, counts straight away. If a part is taller than the window, you scroll through it
//   as usual until its bottom is in view; it holds from there.
// - At the start of a part, pushing up the same way glides back to the start of the one before; inside it, you scroll
//   as usual, and scrolling up stops at its start rather than running on into the one before.
// - The last part holds nothing at its bottom: below it, the page (its footer) scrolls as usual.
// - Page Down, Space and the down arrow go to where a part holds, and from there on to the next; Page Up,
//   Shift-Space and the up arrow, at the start of a part, back to the one before.
// - A scroll inside something that scrolls on its own (marked data-own-scroll), inside an open dialog or already
//   handled by something on the page is left alone. Parts not on the page (a ref to nothing) are skipped.
// Every part is made at least as tall as the window. Returns how far along a push is (0 to 1, for a hint on screen)
// and which part the window is holding on, ready to move on to the next (its place in `parts`, or -1).
export const useSectionLock = (parts, { force = 24, wide = '(min-width: 900px)' } = {}) => {
    const [push, setPush] = useState(0)
    const [holding, setHolding] = useState(-1)
    const state = useRef({ sum: 0, last: 0, lockUntil: 0, glideEnd: 0, frame: 0, size: 0 })
    const all = useRef(parts)
    useEffect(() => { all.current = parts })

    useEffect(() => {
        const media = window.matchMedia(wide)
        const moving = state.current
        const smooth = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const nav = () => document.querySelector('body > nav')?.getBoundingClientRect().height ?? 0
        const present = () => all.current.map((ref) => ref.current).filter(Boolean)

        // Where things are, in the window's own scroll units: for each part on the page, `start` is where it begins
        // (just under the sticky navbar; the first at the top of the page), `hold` as far as it goes before the next
        // (its bottom at the bottom of the window). Then which part the window is in.
        const where = () => {
            const y = window.scrollY
            const els = present()
            const tops = els.map((el) => el.getBoundingClientRect().top + y)
            const starts = tops.map((top, k) => k === 0 ? 0 : Math.max(0, top - nav()))
            const holds = starts.map((start, k) => k + 1 < els.length ? Math.max(start, Math.min(starts[k + 1], tops[k + 1] - window.innerHeight)) : Infinity)
            let k = 0
            while (k + 1 < starts.length && y >= starts[k + 1] - 1) k++
            return { y, k, starts, holds, count: els.length }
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
            const duration = smooth() && Math.abs(way) > 2 ? Math.min(850, 500 + Math.abs(way) * 0.25) : 0
            s.glideEnd = t0 + duration
            s.lockUntil = s.glideEnd + 200
            s.size = Infinity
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

        // Each part is at least a window tall (less the navbar), so the next stays out of sight until you move on and
        // then fills the window. Set here rather than in CSS: the site is zoomed to 90% on wide screens, and this works
        // in the page's own units.
        const size = () => {
            const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1
            const height = media.matches ? `${(window.innerHeight - nav()) / zoom}px` : ''
            for (const part of present()) part.style.minHeight = height
        }

        const update = () => {
            size()
            if (!media.matches) return setHolding(-1)
            const { y, k, starts, holds, count } = where()
            setHolding(count > 1 && k + 1 < count && y >= holds[k] - 1 && y < starts[k + 1] - 1 ? k : -1)
        }

        const onWheel = (event) => {
            if (!media.matches || event.ctrlKey || event.defaultPrevented) return
            if (event.target.closest?.('[data-own-scroll], dialog[open]')) return
            const { y, k, starts, holds, count } = where()
            if (count < 2) return
            const s = state.current
            const now = performance.now()
            const dy = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
            // after a glide, the rest of the same flick (a trackpad keeps sending it, each push smaller) is swallowed
            // until it stops; one clearly stronger than the last is a fresh swipe, and counts
            if (now < s.lockUntil) {
                const size = Math.abs(dy)
                const fresh = now >= s.glideEnd && size >= 8 && size > s.size * 1.5
                s.size = now >= s.glideEnd ? size : Infinity
                if (!fresh) {
                    event.preventDefault()
                    if (now - s.last < 120) s.lockUntil = Math.max(s.glideEnd, Math.min(now + 200, s.lockUntil + 80))
                    s.last = now
                    return
                }
                s.lockUntil = 0
                s.sum = 0
            }
            if (dy > 0 && k + 1 < count) {
                if (y < holds[k] - 1) {
                    // still on the way through a part taller than the window: scroll, but stop at its bottom
                    if (y + dy > holds[k]) { event.preventDefault(); window.scrollTo({ top: holds[k], behavior: 'auto' }) }
                } else {
                    event.preventDefault()
                    if (add(dy)) glide(starts[k + 1])
                }
            } else if (dy < 0 && k > 0) {
                if (y > starts[k] + 1) {
                    // inside a part: scroll up, but stop at its start
                    if (y + dy < starts[k]) { event.preventDefault(); window.scrollTo({ top: starts[k], behavior: 'auto' }) }
                } else {
                    event.preventDefault()
                    if (add(dy)) glide(starts[k - 1])
                }
            }
        }

        const onKey = (event) => {
            if (!media.matches || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
            if (event.target.closest?.('input, textarea, select, button, a, [contenteditable], [data-own-scroll], [role=listbox], dialog[open]')) return
            const down = event.key === 'PageDown' || event.key === 'ArrowDown' || (event.key === ' ' && !event.shiftKey)
            const up = event.key === 'PageUp' || event.key === 'ArrowUp' || (event.key === ' ' && event.shiftKey)
            if (!down && !up) return
            const { y, k, starts, holds, count } = where()
            if (count < 2) return
            if (performance.now() < state.current.glideEnd) return event.preventDefault()
            if (down && k + 1 < count && y < holds[k] - 1) { event.preventDefault(); window.scrollTo({ top: holds[k], behavior: smooth() ? 'smooth' : 'auto' }) }
            else if (down && k + 1 < count) { event.preventDefault(); glide(starts[k + 1]) }
            if (up && k > 0 && Math.abs(y - starts[k]) <= 1) { event.preventDefault(); glide(starts[k - 1]) }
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
    }, [force, wide])

    // a push that stops short fades back out
    useEffect(() => {
        if (push === 0) return
        const timer = setTimeout(() => setPush(0), 400)
        return () => clearTimeout(timer)
    }, [push])

    return { push, holding }
}
