'use client'

import { useEffect, useRef, useState } from 'react'
import { floors } from '../data/architecture'
import Scene, { programme, shots } from './house/Scene'

// The Architecture page's drawing, driven by scrolling. The stage stays pinned while you scroll through a tall
// section: first the whole site, then closer on the house, then the levels lift apart into an exploded view, then
// the camera goes down one level at a time, from the chimney top to the bedrock, with a card for each.
// The camera is the SVG's viewBox, so the drawing stays sharp however close it gets.

// Camera stops in order, each framing a box on the drawing; `hold` is how long it stays (in screen heights of
// scrolling) and `moves` how long the move to the next one takes.
const stops = [
    { box: shots.wide, framing: 'full', hold: 0.5 },
    { box: shots.house, framing: 'full', hold: 0.6 },
    { box: shots.overview, framing: 'full', hold: 0.8 },
    ...shots.levels.map((box) => ({ box, framing: 'card', hold: 0.75 })),
]
const moves = [1, 1.2, 0.8, ...shots.levels.slice(1).map(() => 0.75)]
const FIRST_LEVEL = 3

// Where the framed box sits on screen (fx, fy: its centre, as fractions of the stage) and how much of the stage
// it may fill (cw, ch). On wide screens the card is on the right; on phones it's along the bottom.
const framings = {
    wide: { full: { fx: 0.5, fy: 0.5, cw: 0.92, ch: 0.86 }, card: { fx: 0.4, fy: 0.5, cw: 0.5, ch: 0.74 } },
    narrow: { full: { fx: 0.5, fy: 0.42, cw: 0.96, ch: 0.74 }, card: { fx: 0.5, fy: 0.27, cw: 0.96, ch: 0.42 } },
}

// The scroll distance (in stage heights) at which each stop's hold starts and ends.
const timeline = (() => {
    let at = 0
    return stops.map((stop, i) => {
        const span = { start: at, end: at + stop.hold }
        at = span.end + (moves[i] ?? 0)
        return span
    })
})()
const length = timeline[timeline.length - 1].end

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

const view = (stop, aspect, narrow) => {
    const f = framings[narrow ? 'narrow' : 'wide'][stop.framing]
    const b = stop.box
    const h = Math.max(b.h / f.ch, b.w / (aspect * f.cw)) * 1.04
    return { cx: b.x + b.w / 2 + (0.5 - f.fx) * h * aspect, cy: b.y + b.h / 2 + (0.5 - f.fy) * h, h }
}

// Where scroll distance `s` falls: stop `i`, and how far through the move to stop `i + 1` (0 while holding).
const place = (s) => {
    for (let i = 0; i < stops.length; i++) {
        if (s <= timeline[i].end) return { i, t: 0 }
        if (i + 1 < stops.length && s < timeline[i + 1].start) return { i, t: (s - timeline[i].end) / (timeline[i + 1].start - timeline[i].end) }
    }
    return { i: stops.length - 1, t: 0 }
}

// Everything the stage shows at scroll distance `s`.
const frame = (s, aspect, narrow, still) => {
    const { i, t: raw } = place(s)
    const t = still ? (raw < 0.5 ? 0 : 1) : ease(raw)
    const from = view(stops[i], aspect, narrow)
    const to = i + 1 < stops.length ? view(stops[i + 1], aspect, narrow) : from
    const camera = { cx: from.cx + (to.cx - from.cx) * t, cy: from.cy + (to.cy - from.cy) * t, h: Math.exp(Math.log(from.h) + (Math.log(to.h) - Math.log(from.h)) * t) }
    const w = camera.h * aspect

    // `focus` runs 0, 1, 2… through the levels; the ones above it fade so it can be seen
    const focus = i < FIRST_LEVEL ? -1 : i - FIRST_LEVEL + (i + 1 < stops.length ? t : 0)
    const level = i < FIRST_LEVEL ? (i === FIRST_LEVEL - 1 && raw >= 0.5 ? 0 : -1) : Math.min(floors.length - 1, i - FIRST_LEVEL + (raw >= 0.5 ? 1 : 0))
    const overview = timeline[FIRST_LEVEL - 1]
    return {
        viewBox: `${(camera.cx - w / 2).toFixed(1)} ${(camera.cy - camera.h / 2).toFixed(1)} ${w.toFixed(1)} ${camera.h.toFixed(1)}`,
        explode: smooth(timeline[1].end, overview.start, s),
        intro: 1 - smooth(0.15, timeline[0].end + 0.5, s),
        caption: smooth(overview.start - 0.3, overview.start, s) * (1 - smooth(overview.end, overview.end + 0.4, s)),
        dims: floors.map((_, k) => clamp(focus - k)),
        level,
    }
}

const first = frame(0, 1.6, false, false)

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

const LevelCard = ({ floor }) => (
    <div className='animate-dialog-in motion-reduce:animate-none'>
        <p className='text-[11px] font-medium tracking-[0.12em] text-muted uppercase'>{floor.level === 'R' ? 'Roof' : `Level ${floor.level}`} · {floor.name}</p>
        <div className='mt-3 grid gap-5 divide-y divide-step [&>*:not(:first-child)]:pt-5'>
            {floor.rooms.map((room) => <RoomText key={room.id} room={room}/>)}
        </div>
    </div>
)

// ——— the stage ———

const Building = () => {
    const section = useRef(null)
    const stage = useRef(null)
    const svg = useRef(null)
    const markers = useRef([])
    const [level, setLevel] = useState(-1)

    useEffect(() => {
        const narrowQuery = window.matchMedia('(max-width: 899px)')
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
        let pending = 0
        const update = () => {
            pending = 0
            const box = stage.current.getBoundingClientRect()
            const s = clamp((box.top - section.current.getBoundingClientRect().top) / box.height, 0, length)
            const now = frame(s, box.width / box.height, narrowQuery.matches, motionQuery.matches)
            const style = stage.current.style
            svg.current.setAttribute('viewBox', now.viewBox)
            style.setProperty('--explode', now.explode.toFixed(3))
            style.setProperty('--intro', now.intro.toFixed(3))
            style.setProperty('--caption', now.caption.toFixed(3))
            now.dims.forEach((dim, k) => style.setProperty(`--dim-${k}`, dim.toFixed(3)))
            stage.current.dataset.level = now.level
            setLevel(now.level)
        }
        const schedule = () => { if (!pending) pending = requestAnimationFrame(update) }
        update()
        window.addEventListener('scroll', schedule, { passive: true })
        window.addEventListener('resize', schedule)
        return () => {
            window.removeEventListener('scroll', schedule)
            window.removeEventListener('resize', schedule)
            cancelAnimationFrame(pending)
        }
    }, [])

    // Scroll to the middle of a level's stop.
    const goTo = (k) => markers.current[k]?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start',
    })

    return (
        <>
            <section ref={section} aria-hidden='true'
            className='relative [--stage-h:calc(100svh-60px)] min-[900px]:[--stage-h:calc(100svh/0.9-60px)]'
            style={{ height: `calc(var(--stage-h) * ${(length + 1).toFixed(2)})` }}>
                {floors.map((floor, k) => (
                    <div key={floor.level} ref={(el) => { markers.current[k] = el }} className='absolute left-0 h-px w-px scroll-mt-[60px]'
                    style={{ top: `calc(var(--stage-h) * ${((timeline[k + FIRST_LEVEL].start + timeline[k + FIRST_LEVEL].end) / 2).toFixed(3)})` }}/>
                ))}

                <div ref={stage} data-level='-1' style={{ '--explode': first.explode, '--intro': first.intro, '--caption': 0 }}
                className='group/stage sticky top-[60px] h-[var(--stage-h)] overflow-hidden border-y border-step bg-[#f4efe4]'>
                    <svg ref={svg} viewBox={first.viewBox} preserveAspectRatio='xMidYMid slice' className='absolute inset-0 size-full'>
                        <Scene/>
                    </svg>

                    {/* the drawing's title, over the whole site */}
                    <div className='pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#f4efe4] via-[#f4efe4]/70 to-transparent' style={{ opacity: 'var(--intro)' }}/>
                    <div className='pointer-events-none absolute bottom-[clamp(20px,6vh,64px)] left-[clamp(16px,5.5vw,88px)] max-w-[30rem] text-ink' style={{ opacity: 'var(--intro)' }}>
                        <p className='text-[11px] font-medium tracking-[0.14em] text-muted uppercase'>Drawing A-01 · Axonometric</p>
                        <h2 className='mt-2 text-[clamp(1.75rem,1.2rem+2vw,3rem)] leading-[1.05] font-medium tracking-[-0.03em]'>A house over a waterfall</h2>
                        <p className='mt-3 text-[15px] leading-[1.5] text-muted'>What visitors see sits up in the light. Everything that keeps it running goes down into the rock.</p>
                        <p className='mt-5 text-[13px]'>Scroll to go inside ↓</p>
                    </div>

                    {/* once it's pulled apart */}
                    <p className='pointer-events-none absolute inset-x-0 bottom-[clamp(16px,5vh,48px)] mx-auto w-fit max-w-[calc(100%-32px)] rounded-full border border-step bg-white/90 px-4 py-2 text-center text-[13px] text-ink'
                    style={{ opacity: 'var(--caption)' }}>
                        Exploded view: every level lifted apart, so you can see inside
                    </p>

                    {/* the levels, to jump between them */}
                    <ol className='absolute top-3 left-3 flex gap-1 min-[900px]:top-1/2 min-[900px]:left-[clamp(16px,2.5vw,40px)] min-[900px]:-translate-y-1/2 min-[900px]:flex-col'
                    style={{ opacity: 'var(--explode)' }}>
                        {floors.map((floor, k) => (
                            <li key={floor.level}>
                                <button type='button' tabIndex={-1} onClick={() => goTo(k)}
                                className={`flex items-center gap-2 rounded-full border px-2.5 py-1 text-[12px] leading-none transition-colors ${k === level ? 'border-ink bg-ink text-white' : 'border-step bg-white/85 text-ink hover:border-muted'}`}>
                                    <span className='font-medium'>{floor.level}</span>
                                    <span className='hidden min-[900px]:inline'>{floor.name}</span>
                                </button>
                            </li>
                        ))}
                    </ol>

                    {level >= 0 && (
                        <div className='absolute inset-x-3 bottom-3 max-h-[54%] overflow-y-auto overscroll-contain rounded-2xl border border-step bg-white/95 p-5 text-ink shadow-[0_24px_60px_rgb(47_44_40/0.14)] backdrop-blur
                        min-[900px]:inset-x-auto min-[900px]:top-1/2 min-[900px]:right-[clamp(16px,4vw,64px)] min-[900px]:bottom-auto min-[900px]:max-h-[86%] min-[900px]:w-[min(400px,34%)] min-[900px]:-translate-y-1/2 min-[900px]:p-6'>
                            <LevelCard key={level} floor={floors[level]}/>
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
