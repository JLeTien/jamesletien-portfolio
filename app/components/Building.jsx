'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { floors } from '../data/architecture'
import Scene, { programme, shots } from './house/Scene'

// The Architecture page's drawing, one screen tall. It opens on the whole site; the first scroll down (or swipe,
// or arrow key, or the button) is caught and spent on one move: the camera zooms in and the levels lift apart.
// After that the page scrolls as normal, and you look inside by tapping a level, in the drawing or in the list.
// The camera is the SVG's viewBox, so the drawing stays sharp however close it gets.

// Where the framed box sits on screen (fx, fy: its centre, as fractions of the stage) and how much of the stage
// it may fill (cw, ch). On wide screens a level's card is on the right; on phones it's along the bottom.
const framings = {
    wide: { full: { fx: 0.5, fy: 0.5, cw: 0.92, ch: 0.86 }, card: { fx: 0.4, fy: 0.5, cw: 0.5, ch: 0.74 } },
    narrow: { full: { fx: 0.5, fy: 0.42, cw: 0.96, ch: 0.74 }, card: { fx: 0.5, fy: 0.27, cw: 0.96, ch: 0.42 } },
}

// What the stage shows for each place you can be: the whole site, the exploded overview, or one level.
const targetFor = (place) => {
    if (place === 'site') return { box: shots.wide, framing: 'full', explode: 0, focus: -1, intro: 1, caption: 0, level: -1 }
    if (place === 'overview') return { box: shots.overview, framing: 'full', explode: 1, focus: -1, intro: 0, caption: 1, level: -1 }
    return { box: shots.levels[place], framing: 'card', explode: 1, focus: place, intro: 0, caption: 0, level: place }
}

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

// The numbers to draw a place with, on a stage of this shape.
const resolve = (place, aspect, narrow) => {
    const target = targetFor(place)
    const f = framings[narrow ? 'narrow' : 'wide'][target.framing]
    const b = target.box
    const h = Math.max(b.h / f.ch, b.w / (aspect * f.cw)) * 1.04
    return { cx: b.x + b.w / 2 + (0.5 - f.fx) * h * aspect, cy: b.y + b.h / 2 + (0.5 - f.fy) * h, h, explode: target.explode, focus: target.focus, intro: target.intro, caption: target.caption, level: target.level }
}

const mix = (a, b, t) => ({
    cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, h: Math.exp(Math.log(a.h) + (Math.log(b.h) - Math.log(a.h)) * t),
    explode: a.explode + (b.explode - a.explode) * t, focus: a.focus + (b.focus - a.focus) * t,
    intro: a.intro + (b.intro - a.intro) * t, caption: a.caption + (b.caption - a.caption) * t,
})

const first = resolve('site', 1.6, false)
const firstViewBox = `${(first.cx - first.h * 0.8).toFixed(1)} ${(first.cy - first.h / 2).toFixed(1)} ${(first.h * 1.6).toFixed(1)} ${first.h.toFixed(1)}`

// ——— the card for a level ———

const Status = ({ building }) => (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] ${building ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
        <span aria-hidden='true' className={`size-1.5 rounded-full ${building ? 'bg-amber-500' : 'bg-emerald-500'}`}/>
        {building ? 'Under construction' : 'Open'}
    </span>
)

const RoomText = ({ room }) => {
    const building = room.status === 'building'
    const { n, colour } = programme[room.id]
    return (
        <div>
            <div className='flex items-start justify-between gap-3'>
                <div className='flex items-start gap-2.5'>
                    <span aria-hidden='true' className='mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-ink text-[10px] font-semibold' style={{ background: colour }}>{n}</span>
                    <div>
                        <h3 className='text-[20px] leading-tight font-medium tracking-[-0.02em]'>{room.name}</h3>
                        <p className='mt-0.5 text-[12px] text-muted'>{room.tech}</p>
                    </div>
                </div>
                <Status building={building}/>
            </div>
            <p className='mt-2.5 text-[14px] leading-[1.5]'>{room.does}</p>
            {building && room.today && (
                <div className='mt-3 rounded-lg bg-ground p-3'>
                    <p className='text-[12px] font-medium'>Until it’s built</p>
                    <p className='mt-1 text-[13px] leading-[1.5] text-muted'>{room.today}</p>
                </div>
            )}
            <ul className='mt-3 flex flex-wrap gap-1.5' aria-label='Built with'>
                {room.builtWith.map((tool) => <li key={tool} className='rounded-full bg-step px-2.5 py-1 text-[12px] leading-none'>{tool}</li>)}
            </ul>
            <p className='mt-3 text-[12px] text-muted'>{room.cost}</p>
        </div>
    )
}

const IconButton = ({ label, onClick, disabled, children }) => (
    <button type='button' aria-label={label} title={label} onClick={onClick} disabled={disabled}
    className='grid size-7 place-items-center rounded-full border border-step text-[13px] leading-none transition-colors hover:border-muted disabled:opacity-30 disabled:hover:border-step'>
        {children}
    </button>
)

const LevelCard = ({ k, onGo, onClose }) => {
    const floor = floors[k]
    return (
        <div className='animate-dialog-in motion-reduce:animate-none'>
            <div className='flex items-center justify-between gap-3'>
                <p className='text-[11px] font-medium tracking-[0.12em] text-muted uppercase'>{floor.level === 'R' ? 'Roof' : `Level ${floor.level}`} · {floor.name}</p>
                <div className='flex gap-1'>
                    <IconButton label='Up a level' onClick={() => onGo(k - 1)} disabled={k === 0}>↑</IconButton>
                    <IconButton label='Down a level' onClick={() => onGo(k + 1)} disabled={k === floors.length - 1}>↓</IconButton>
                    <IconButton label='Back to all levels' onClick={onClose}>×</IconButton>
                </div>
            </div>
            <div className='mt-3 grid gap-5 divide-y divide-step [&>*:not(:first-child)]:pt-5'>
                {floor.rooms.map((room) => <RoomText key={room.id} room={room}/>)}
            </div>
        </div>
    )
}

// ——— the stage ———

const Building = () => {
    const stage = useRef(null)
    const svg = useRef(null)
    const place = useRef('site')      // where the camera is headed
    const shown = useRef(null)        // what's on screen right now
    const frameId = useRef(0)
    const busy = useRef(false)        // the opening move is playing: the page holds still
    const [open, setOpen] = useState(false)
    const [level, setLevel] = useState(-1)

    const measure = () => {
        const box = stage.current.getBoundingClientRect()
        return { aspect: box.width / box.height, narrow: window.matchMedia('(max-width: 899px)').matches }
    }
    const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const draw = useCallback((now, aspect) => {
        const w = now.h * aspect
        const style = stage.current.style
        svg.current.setAttribute('viewBox', `${(now.cx - w / 2).toFixed(1)} ${(now.cy - now.h / 2).toFixed(1)} ${w.toFixed(1)} ${now.h.toFixed(1)}`)
        style.setProperty('--explode', now.explode.toFixed(3))
        style.setProperty('--intro', now.intro.toFixed(3))
        style.setProperty('--caption', now.caption.toFixed(3))
        floors.forEach((_, k) => style.setProperty(`--dim-${k}`, clamp(now.focus - k).toFixed(3)))
        shown.current = now
    }, [])

    // Move the camera to a place: the site, the overview, or a level's number.
    const go = useCallback((to, duration = 900) => {
        const { aspect, narrow } = measure()
        const target = resolve(to, aspect, narrow)
        const from = shown.current ?? target
        place.current = to
        setLevel(target.level)
        stage.current.dataset.level = target.level
        cancelAnimationFrame(frameId.current)
        const ms = still() ? 0 : duration
        const start = performance.now()
        const step = (time) => {
            const t = ms ? clamp((time - start) / ms) : 1
            draw(mix(from, target, ease(t)), aspect)
            if (t < 1) frameId.current = requestAnimationFrame(step)
            else busy.current = false
        }
        frameId.current = requestAnimationFrame(step)
    }, [draw])

    const openUp = useCallback(() => {
        busy.current = true
        setOpen(true)
        stage.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
        go('overview', 1700)
    }, [go])

    const close = () => { setOpen(false); go('site', 1300) }

    useEffect(() => {
        const { aspect } = measure()
        draw(resolve('site', aspect, measure().narrow), aspect)

        // the first scroll down, while the drawing is on screen, opens it instead of moving the page
        const onScreen = () => { const box = stage.current.getBoundingClientRect(); return box.top < window.innerHeight * 0.85 && box.bottom > window.innerHeight * 0.3 }
        const catchIt = (e) => {
            if (busy.current) { e.preventDefault(); return }
            if (place.current !== 'site' || !onScreen()) return
            e.preventDefault()
            openUp()
        }
        let touchY = null
        const onWheel = (e) => { if (busy.current) e.preventDefault(); else if (e.deltaY > 0) catchIt(e) }
        const onTouchStart = (e) => { touchY = e.touches[0].clientY }
        const onTouchMove = (e) => { if (busy.current) e.preventDefault(); else if (touchY != null && touchY - e.touches[0].clientY > 8) catchIt(e) }
        const onKey = (e) => {
            if (e.target.closest?.('input, textarea, select, button, a, [contenteditable]')) return
            if (['ArrowDown', 'PageDown', ' '].includes(e.key)) catchIt(e)
            else if (e.key === 'Escape' && typeof place.current === 'number') go('overview')
        }
        const onResize = () => { const m = measure(); cancelAnimationFrame(frameId.current); busy.current = false; draw(resolve(place.current, m.aspect, m.narrow), m.aspect) }

        window.addEventListener('wheel', onWheel, { passive: false })
        window.addEventListener('touchstart', onTouchStart, { passive: true })
        window.addEventListener('touchmove', onTouchMove, { passive: false })
        window.addEventListener('keydown', onKey)
        window.addEventListener('resize', onResize)
        return () => {
            window.removeEventListener('wheel', onWheel)
            window.removeEventListener('touchstart', onTouchStart)
            window.removeEventListener('touchmove', onTouchMove)
            window.removeEventListener('keydown', onKey)
            window.removeEventListener('resize', onResize)
            cancelAnimationFrame(frameId.current)
        }
    }, [draw, go, openUp])

    // Tapping a level in the drawing looks inside it; tapping the paper around it steps back out.
    const onDrawingClick = (e) => {
        if (place.current === 'site') { openUp(); return }
        // the first level under the finger that isn't faded out (the ones above the level you're on are)
        const dim = (k) => parseFloat(stage.current.style.getPropertyValue(`--dim-${k}`)) || 0
        const hit = document.elementsFromPoint(e.clientX, e.clientY).map((el) => el.closest('[data-k]')).find((el) => el && dim(el.dataset.k) < 0.5)
        if (hit) go(Number(hit.dataset.k))
        else if (typeof place.current === 'number') go('overview')
    }

    return (
        <>
            <section aria-label='The house, as an exploded drawing' className='[--stage-h:calc(100svh-60px)] min-[900px]:[--stage-h:calc(100svh/0.9-60px)]'>
                <div ref={stage} data-level='-1' data-open={open} style={{ '--explode': 0, '--intro': 1, '--caption': 0 }}
                className='group/stage relative h-[var(--stage-h)] scroll-mt-[60px] overflow-hidden border-y border-step bg-[#f4efe4]'>
                    <svg ref={svg} viewBox={firstViewBox} preserveAspectRatio='xMidYMid slice' aria-hidden='true' onClick={onDrawingClick}
                    className='absolute inset-0 size-full cursor-pointer'>
                        <Scene/>
                    </svg>

                    {/* the drawing's title, over the whole site */}
                    <div className='pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#f4efe4] via-[#f4efe4]/70 to-transparent' style={{ opacity: 'var(--intro)' }}/>
                    <div className={`absolute bottom-[clamp(20px,6vh,64px)] left-[clamp(16px,5.5vw,88px)] max-w-[30rem] text-ink ${open ? 'pointer-events-none' : ''}`} style={{ opacity: 'var(--intro)' }}>
                        <p className='text-[11px] font-medium tracking-[0.14em] text-muted uppercase'>Drawing A-01 · Axonometric</p>
                        <h2 className='mt-2 text-[clamp(1.75rem,1.2rem+2vw,3rem)] leading-[1.05] font-medium tracking-[-0.03em]'>A house over a waterfall</h2>
                        <p className='mt-3 text-[15px] leading-[1.5] text-muted'>What visitors see sits up in the light. Everything that keeps it running goes down into the rock.</p>
                        <button type='button' onClick={openUp} tabIndex={open ? -1 : 0}
                        className='mt-5 rounded-full bg-ink px-4 py-2 text-[13px] leading-none font-medium text-white transition-opacity hover:opacity-85'>
                            Scroll to open it up ↓
                        </button>
                    </div>

                    {/* once it's pulled apart */}
                    <div className={`absolute inset-x-0 bottom-[clamp(16px,5vh,48px)] mx-auto flex w-fit max-w-[calc(100%-32px)] items-center gap-3 rounded-full border border-step bg-white/90 py-1.5 pr-1.5 pl-4 text-[13px] text-ink ${level === -1 && open ? '' : 'pointer-events-none'}`}
                    style={{ opacity: 'var(--caption)' }}>
                        <span>Tap a level to look inside</span>
                        <button type='button' onClick={close} tabIndex={level === -1 && open ? 0 : -1}
                        className='tap rounded-full border border-step px-3 py-1 text-[12px] leading-none whitespace-nowrap transition-colors hover:border-muted'>
                            Put it back together
                        </button>
                    </div>

                    {/* the levels, to jump between them */}
                    <ol className={`absolute top-3 left-3 flex gap-1 min-[900px]:top-1/2 min-[900px]:left-[clamp(16px,2.5vw,40px)] min-[900px]:-translate-y-1/2 min-[900px]:flex-col ${open ? '' : 'pointer-events-none'}`}
                    style={{ opacity: 'var(--explode)' }} aria-label='Levels'>
                        {floors.map((floor, k) => (
                            <li key={floor.level}>
                                <button type='button' tabIndex={open ? 0 : -1} onClick={() => go(k)} aria-pressed={k === level}
                                className={`flex items-center justify-center gap-2 rounded-full border px-2.5 py-1 text-[12px] leading-none pointer-coarse:min-h-8 pointer-coarse:min-w-8 transition-colors ${k === level ? 'border-ink bg-ink text-white' : 'border-step bg-white/85 text-ink hover:border-muted'}`}>
                                    <span className='font-medium'>{floor.level}</span>
                                    <span className='hidden min-[900px]:inline'>{floor.name}</span>
                                </button>
                            </li>
                        ))}
                    </ol>

                    {level >= 0 && (
                        <div aria-live='polite' className='absolute inset-x-3 bottom-3 max-h-[54%] overflow-y-auto overscroll-contain rounded-2xl border border-step bg-white/95 p-5 text-ink shadow-float backdrop-blur
                        min-[900px]:inset-x-auto min-[900px]:top-1/2 min-[900px]:right-[clamp(16px,4vw,64px)] min-[900px]:bottom-auto min-[900px]:max-h-[86%] min-[900px]:w-[min(400px,34%)] min-[900px]:-translate-y-1/2 min-[900px]:p-6'>
                            <LevelCard key={level} k={level} onGo={(k) => go(k)} onClose={() => go('overview')}/>
                        </div>
                    )}
                </div>
            </section>

            {/* the same levels as plain text, for screen readers */}
            <section className='sr-only' aria-label='The levels of the house'>
                <ol>
                    {floors.map((floor) => (
                        <li key={floor.level}>
                            <h2>{floor.name}</h2>
                            {floor.rooms.map((room) => (
                                <div key={room.id}>
                                    <h3>{room.name} ({room.tech}), {room.status === 'building' ? 'under construction' : 'open'}</h3>
                                    <p>{room.does}</p>
                                    {room.status === 'building' && room.today && <p>Until it’s built: {room.today}</p>}
                                    <p>Built with {room.builtWith.join(', ')}. {room.cost}</p>
                                </div>
                            ))}
                        </li>
                    ))}
                </ol>
            </section>
        </>
    )
}

export default Building
