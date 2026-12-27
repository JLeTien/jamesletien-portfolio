'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

// My playlists as two rows of covers drifting across the screen, the top one leftwards and the bottom one rightwards.
// Each row is its items laid out a few times over, end to end, and moved along on an animation frame; it wraps by its
// own width so it never runs out. You can grab a row and drag or fling it either way; it drifts on again after.
// Hovering a cover stops both rows and shows a card about the playlist beside it; clicking opens it (`onOpen`).
// With reduced motion the rows don't drift, but you can still drag them.

const speed = 24          // how fast the rows drift, in px a second
const sizes = [1, 0.78, 0.9, 0.72, 0.96, 0.82, 0.88, 0.75]   // each cover's size against the largest, in turn
const aligns = ['self-center', 'self-start', 'self-end', 'self-center', 'self-start', 'self-end']

const count = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`
const names = (artists) => artists.map((artist) => artist.name).join(', ')
const wrap = (x, w) => ((x % w) + w) % w
// the site zooms to 90% on wide screens; pointer positions are in the window's px, the rows move in the page's
const zoom = () => Number(getComputedStyle(document.documentElement).zoom) || 1

// What hovering a cover shows: what the playlist is, what it says about itself, and its first few songs.
const Card = ({ playlist, side }) => (
    <div className={`pointer-events-none absolute top-0 z-30 w-[17rem] rounded-xl bg-white p-4 text-left shadow-[0_12px_40px_rgb(0_0_0/0.14)]
    ${side === 'left' ? 'right-full mr-3' : 'left-full ml-3'}`}>
        <p className='text-[12px] leading-[1.4] text-muted'>
            {playlist.collaborative ? 'Shared playlist' : 'Playlist'} · {count(playlist.total)}
        </p>
        <p className='mt-1 text-[15px] leading-[1.3] font-medium tracking-[-0.01em]'>{playlist.name}</p>
        {playlist.owner && <p className='mt-0.5 text-[12px] leading-[1.4] text-muted'>by {playlist.owner}</p>}
        {playlist.description && <p className='mt-2 line-clamp-3 text-[13px] leading-[1.4] text-muted'>{playlist.description}</p>}
        {playlist.tracks.length > 0 && (
            <ul className='mt-3 grid gap-1.5 border-t border-step pt-3'>
                {playlist.tracks.slice(0, 3).map((song) => (
                    <li key={song.id} className='grid grid-cols-[28px_minmax(0,1fr)] items-center gap-x-2.5'>
                        {song.image
                            ? <Image src={song.image} alt='' width={56} height={56} sizes='28px' className='size-7 rounded-[3px] object-cover'/>
                            : <span className='size-7 rounded-[3px] bg-step'/>}
                        <span className='min-w-0 text-[12px] leading-[1.3]'>
                            <span className='block truncate'>{song.name}</span>
                            <span className='block truncate text-muted'>{names(song.artists)}</span>
                        </span>
                    </li>
                ))}
            </ul>
        )}
        <p className='mt-3 text-[12px] leading-[1.4] text-blue-600'>Click to see all the songs</p>
    </div>
)

// One row. `direction` is 1 to drift leftwards, -1 rightwards; `still` (a ref) is true while anything is hovered.
const Row = ({ items, row, direction, still, hover, setHover, onOpen }) => {
    const frame = useRef(null)   // the window onto the row, which clips it at the sides
    const track = useRef(null)   // the strip that moves
    const group = useRef(null)   // the first time through the items, whose width the strip wraps by
    const [copies, setCopies] = useState(2)
    const motion = useRef({ offset: 0, width: 0, pace: 1, fling: 0, grab: null, dragged: false, seen: false })

    // enough copies to cover the window with one to spare, as the row or the window changes size
    useEffect(() => {
        const measure = () => {
            if (!group.current || !frame.current) return  // the row has gone, as the page changes
            const width = group.current.offsetWidth
            motion.current.width = width
            if (width) setCopies(Math.max(2, Math.ceil(frame.current.offsetWidth / width) + 1))
        }
        const resize = new ResizeObserver(measure)
        resize.observe(group.current)
        resize.observe(frame.current)
        const view = new IntersectionObserver(([entry]) => { motion.current.seen = entry.isIntersecting })
        view.observe(frame.current)
        return () => { resize.disconnect(); view.disconnect() }
    }, [])

    // the drift, eased to a stop while anything is hovered and back up after; a fling slows down into it
    useEffect(() => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
        let last = performance.now()
        let id
        const tick = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            const m = motion.current
            if (m.seen && !m.grab) {
                const target = still.current || reduce.matches ? 0 : 1
                m.pace += (target - m.pace) * Math.min(1, dt * 5)
                m.fling *= Math.exp(-dt * (still.current ? 10 : 2.2))
                m.offset += (speed * direction * m.pace + m.fling) * dt
            }
            if (m.width && track.current) track.current.style.transform = `translate3d(${-wrap(m.offset, m.width)}px,0,0)`
            id = requestAnimationFrame(tick)
        }
        id = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(id)
    }, [direction, still])

    // a sideways scroll on a trackpad moves the row too
    useEffect(() => {
        const el = frame.current
        const onWheel = (event) => {
            if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
            event.preventDefault()
            motion.current.offset += event.deltaX / zoom()
            motion.current.fling = 0
        }
        el.addEventListener('wheel', onWheel, { passive: false })
        return () => el.removeEventListener('wheel', onWheel)
    }, [])

    // Dragging: a press holds the row; once it has moved a few px it's a drag (and not a click), and the row follows
    // the pointer. Let go and it carries on at the speed you threw it.
    const down = (event) => {
        if (event.button !== 0) return
        const m = motion.current
        m.dragged = false
        m.grab = { id: event.pointerId, x: event.clientX, from: m.offset, moved: false, trail: [{ t: event.timeStamp, x: event.clientX }] }
    }
    const move = (event) => {
        const m = motion.current
        const grab = m.grab
        if (!grab || event.pointerId !== grab.id) return
        const dx = (event.clientX - grab.x) / zoom()
        if (!grab.moved && Math.abs(dx) > 5) {
            grab.moved = true
            frame.current.setPointerCapture(event.pointerId)
            frame.current.dataset.dragging = ''
            setHover(null)
        }
        if (!grab.moved) return
        m.offset = grab.from - dx
        grab.trail.push({ t: event.timeStamp, x: event.clientX })
        while (grab.trail.length > 2 && event.timeStamp - grab.trail[0].t > 100) grab.trail.shift()
    }
    const up = (event, cancelled = false) => {
        const m = motion.current
        const grab = m.grab
        if (!grab || event.pointerId !== grab.id) return
        m.grab = null
        if (!grab.moved) return
        delete frame.current.dataset.dragging
        m.dragged = true
        const first = grab.trail[0]
        const ms = event.timeStamp - first.t
        const thrown = !cancelled && ms > 0 && ms < 150 ? -((event.clientX - first.x) / zoom()) / (ms / 1000) : 0
        m.pace = 0
        m.fling = Math.max(-3000, Math.min(3000, thrown))
    }
    // the click at the end of a drag doesn't open anything
    const click = (event) => {
        if (!motion.current.dragged) return
        motion.current.dragged = false
        event.preventDefault()
        event.stopPropagation()
    }

    // Hovering with a mouse (or focusing with the keyboard) stops the rows and shows the card, on whichever side of the
    // cover has more room. A cover focused from the keyboard is brought into view first.
    const enter = (key, el) => {
        const box = el.getBoundingClientRect()
        setHover({ key, row, side: box.left + box.width / 2 > window.innerWidth / 2 ? 'left' : 'right' })
    }
    const leave = (key) => setHover((h) => (h?.key === key ? null : h))
    const focus = (key, event) => {
        const el = event.currentTarget
        if (!el.matches(':focus-visible')) return
        const m = motion.current
        const li = el.parentElement
        m.offset = Math.max(0, li.offsetLeft - (frame.current.offsetWidth - li.offsetWidth) / 2)
        m.fling = 0
        track.current.style.transform = `translate3d(${-wrap(m.offset, m.width || 1)}px,0,0)`
        enter(key, el)
    }

    return (
        <div ref={frame} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => up(e, true)}
        onClickCapture={click} onDragStart={(e) => e.preventDefault()}
        className={`relative min-w-0 cursor-grab touch-pan-y overflow-x-clip select-none data-[dragging]:cursor-grabbing ${hover?.row === row ? 'z-20' : 'z-0'}`}>
            <div ref={track} className='flex w-max will-change-transform'>
                {Array.from({ length: copies }, (_, copy) => (
                    <ul key={copy} ref={copy === 0 ? group : undefined} aria-hidden={copy > 0 || undefined}
                    aria-label={copy === 0 ? `Playlists, row ${row + 1}` : undefined}
                    className='flex h-[var(--cover)] items-center gap-x-[var(--gap)] pr-[var(--gap)]'>
                        {items.map((playlist, i) => {
                            const key = `${copy}-${playlist.id}`
                            const shown = hover?.key === key
                            return (
                                <li key={playlist.id} className={`relative shrink-0 ${aligns[(i + row * 2) % aligns.length]} ${shown ? 'z-30' : ''}`}
                                style={{ width: `calc(var(--cover) * ${sizes[(i + row * 3) % sizes.length]})` }}>
                                    <button type='button' tabIndex={copy > 0 ? -1 : undefined} aria-haspopup='dialog'
                                    aria-label={`${playlist.name}, ${count(playlist.total)}`}
                                    onClick={() => onOpen(playlist)}
                                    onPointerEnter={(e) => e.pointerType === 'mouse' && !motion.current.grab?.moved && enter(key, e.currentTarget)}
                                    onPointerLeave={(e) => e.pointerType === 'mouse' && leave(key)}
                                    onFocus={(e) => focus(key, e)} onBlur={() => leave(key)}
                                    className='block w-full cursor-[inherit] rounded-md outline-offset-4'>
                                        <span className={`block overflow-hidden rounded-md bg-step shadow-[0_8px_24px_rgb(0_0_0/0.10)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
                                        ${shown ? '-translate-y-1 scale-[1.03]' : ''} motion-reduce:transition-none`}>
                                            {playlist.image
                                                ? <Image src={playlist.image} alt='' width={640} height={640} draggable={false}
                                                sizes='(min-width: 900px) 18vw, 40vw' className='aspect-square h-auto w-full object-cover'/>
                                                : <span className='block aspect-square'/>}
                                        </span>
                                    </button>
                                    {shown && <Card playlist={playlist} side={hover.side}/>}
                                </li>
                            )
                        })}
                    </ul>
                ))}
            </div>
        </div>
    )
}

const Discover = ({ playlists, onOpen }) => {
    const [hover, setHover] = useState(null)   // the cover hovered: { key, row, side }, or null
    const still = useRef(false)
    useEffect(() => { still.current = !!hover }, [hover])
    const rows = [playlists.filter((_, i) => i % 2 === 0), playlists.filter((_, i) => i % 2 === 1)]

    return (
        <div className='relative grid gap-y-[clamp(20px,3vh,44px)] [--cover:clamp(132px,min(21vw,31vh),400px)] [--gap:clamp(18px,2.2vw,40px)]'>
            {rows.map((items, row) => items.length > 0 && (
                <Row key={row} items={items} row={row} direction={row === 0 ? 1 : -1} still={still} hover={hover} setHover={setHover} onOpen={onOpen}/>
            ))}
            {/* the rows fade out at the sides of the screen */}
            <span aria-hidden='true' className='pointer-events-none absolute inset-y-0 left-0 z-30 w-[clamp(24px,6vw,96px)] bg-gradient-to-r from-ground to-transparent'/>
            <span aria-hidden='true' className='pointer-events-none absolute inset-y-0 right-0 z-30 w-[clamp(24px,6vw,96px)] bg-gradient-to-l from-ground to-transparent'/>
        </div>
    )
}

export default Discover
