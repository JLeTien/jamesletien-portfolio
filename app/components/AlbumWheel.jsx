'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Record } from './NowPlaying'
import SpotifyPlayer, { warmSpotify } from './SpotifyPlayer'

// Albums I've played, stood side by side round a wheel that turns in 3D, the one at the front full size and the rest
// curving away. It turns slowly by itself; drag or fling it (or swipe sideways on a trackpad) to turn it, or press
// Spin. When a spin or fling comes to rest, the album at the front is picked: it comes out towards you, its record
// slides out of the sleeve, and what it is shows underneath, with Play. Clicking any cover turns to it and picks it.
// The arrow keys turn it one album at a time and Enter picks the one at the front. With reduced motion it doesn't
// turn by itself, and Spin picks one at random straight away.
//
// Each cover is placed round the wheel here, on an animation frame and outside React: where it sits, how it's turned,
// and which is in front of which. That last part isn't left to the browser's 3D, which Safari gets wrong for a wheel
// like this, drawing covers at the back over the ones in front. Covers facing away show a plain back. A cover's width
// comes from CSS (`--c`); on a phone the wheel holds the first `phone` albums, edge to edge, and on a wider screen up
// to all of them, closer together the more there are, overlapping like a stack, so it's never more than about three
// covers across. A cover's picture loads only once the wheel is near the screen and the cover has come round towards
// the front.

// speeds are in albums a second, so it feels the same however many there are
const drift = 0.16        // how fast it turns by itself
const friction = 1.5      // how quickly a fling slows (the higher, the sooner)
const settle = 1.4        // below this speed it eases into place
const flung = 5           // a let-go faster than this picks what it stops on
const spun = [17, 34]     // how fast Spin sets it going, at least and at most
export const phone = 16   // the most albums on a phone
const tilt = 0.09         // how much higher the back of the wheel sits, as if seen from a little above

const zoom = () => Number(getComputedStyle(document.documentElement).zoom) || 1
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const mod = (x, n) => ((x % n) + n) % n
const plays = (n) => `${n} ${n === 1 ? 'play' : 'plays'}`
const spent = (ms) => {
    const minutes = Math.round(ms / 60000)
    return minutes >= 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes} min`
}

const AlbumWheel = ({ albums: all }) => {
    // whether it's on a phone isn't known until the page is running, so the covers are put up once it is
    const [narrow, setNarrow] = useState(null)
    useEffect(() => {
        const media = window.matchMedia('(max-width: 639px)')
        const set = () => setNarrow(media.matches)
        set()
        media.addEventListener('change', set)
        return () => media.removeEventListener('change', set)
    }, [])
    const albums = narrow ? all.slice(0, phone) : all
    const n = albums.length
    const step = 360 / n
    const apart = Math.min(1.1, 6 * Math.tan(Math.PI / n))  // how far apart the covers stand, in covers
    const stage = useRef(null)
    const covers = useRef([])
    // angle: how far round it's turned, in degrees (the album at the front is angle / step); v: how fast, in degrees a second;
    // mode: 'drift' (turning by itself), 'free' (after a fling, slowing), 'snap' (easing into place at `target`),
    // 'held' (stopped, with one picked or while dragged); out: the one picked; shown: the one drawn out, `pull` of the way
    // (0 to 1), which goes back in before another comes out; width: a cover's, in pixels
    const m = useRef({ angle: 0, v: 0, mode: 'drift', target: 0, frame: 0, last: 0, pick: false, drag: null, seen: false, near: false, wheelAt: 0, out: null, shown: null, pull: 0, width: 160 })
    const [front, setFront] = useState(0)
    const [picked, setPicked] = useState(null)
    const [playing, setPlaying] = useState(false)
    const [loaded, setLoaded] = useState(() => new Set())

    // the one picked comes out (and the last one goes back) on the wheel's own frames
    useEffect(() => {
        m.current.out = picked
        m.current.run?.()
    }, [picked])

    useEffect(() => {
        if (narrow == null || !n) return
        const s = m.current
        const paint = () => {
            const w = s.width
            const r = (w * apart) / (2 * Math.tan(Math.PI / n))
            let come = null  // covers come round towards the front whose pictures aren't loaded yet
            covers.current.forEach((el, i) => {
                if (!el) return
                const turn = mod(i * step - s.angle + 180, 360) - 180  // 0 at the front
                const a = (turn * Math.PI) / 180
                const near = Math.cos(a)
                const pull = s.shown === i ? s.pull : 0
                const x = r * Math.sin(a) - pull * w * 0.14
                const z = r * (near - 1) + pull * w * 0.42
                const y = r * (near - 1) * tilt - pull * w * 0.06
                el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${turn.toFixed(2)}deg)`
                el.style.zIndex = String(Math.round(1000 + z))
                // the further round from the front, the fainter
                el.style.setProperty('--o', String(Math.max(0.12, 0.25 + 0.75 * near)))
                const back = near < 0 ? '1' : ''
                if (el.dataset.back !== back) el.dataset.back = back
                if (s.near && near > 0.3 && !el.dataset.load) {
                    el.dataset.load = '1'
                    ;(come ??= []).push(i)
                }
            })
            if (come) setLoaded((had) => new Set([...had, ...come]))
        }
        // eases the picked one out, or the last one back in; says whether it's still moving
        const draw = (dt) => {
            if (s.shown !== s.out && s.pull === 0) s.shown = s.out
            const goal = s.shown != null && s.shown === s.out ? 1 : 0
            if (s.pull === goal) return false
            const next = s.pull + (goal - s.pull) * Math.min(1, dt * 7)
            s.pull = still() || Math.abs(goal - next) < 0.005 ? goal : next
            return true
        }
        const rest = () => {
            const i = mod(Math.round(s.angle / step), n)
            setFront(i)
            if (s.pick) { s.pick = false; setPicked(i); s.mode = 'held' } else s.mode = still() ? 'held' : 'drift'
        }
        const tick = (now) => {
            const dt = Math.min(0.05, (now - s.last) / 1000)
            s.last = now
            if (s.mode === 'drift' && !s.drag) s.angle += drift * step * dt
            else if (s.mode === 'free') {
                s.angle += s.v * dt
                s.v *= Math.exp(-friction * dt)
                // a trackpad swipe holds it where it's put until the swipe ends
                if (Math.abs(s.v) < settle * step && now - s.wheelAt > 140) {
                    s.mode = 'snap'
                    s.target = (s.v >= 0 ? Math.ceil(s.angle / step) : Math.floor(s.angle / step)) * step
                }
            } else if (s.mode === 'snap') {
                const d = s.target - s.angle
                s.v += (d * 60 - s.v * 14) * dt
                s.angle += s.v * dt
                if (Math.abs(d) < 0.05 && Math.abs(s.v) < 1) { s.angle = s.target; s.v = 0; paint(); rest() }
            }
            const pulling = draw(dt)
            paint()
            s.frame = s.seen && (s.mode !== 'held' || s.drag || pulling) ? requestAnimationFrame(tick) : 0
        }
        s.run = () => { if (!s.frame && s.seen) { s.last = performance.now(); s.frame = requestAnimationFrame(tick) } }
        s.paint = paint
        s.rest = rest
        if (still()) s.mode = 'held'

        // a cover's width sets the wheel's size
        const measure = () => { s.width = covers.current[0]?.offsetWidth || 160; paint() }
        const sizing = new ResizeObserver(measure)
        sizing.observe(stage.current)
        measure()

        // it turns only while it's on screen, and its pictures load once it's near
        const watch = new IntersectionObserver(([entry]) => {
            s.seen = entry.isIntersecting
            if (s.seen) s.run()
        })
        const nearby = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !s.near) { s.near = true; paint() }
        }, { rootMargin: '800px 0px' })
        watch.observe(stage.current)
        nearby.observe(stage.current)

        // a sideways swipe on a trackpad turns it; an up-and-down one scrolls the page as usual
        const box = stage.current
        const onWheel = (event) => {
            if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
            event.preventDefault()
            const per = step / (s.width * apart)
            s.angle += event.deltaX * per
            s.v = Math.max(-13 * step, Math.min(13 * step, event.deltaX * per * 30))
            s.mode = 'free'
            s.wheelAt = performance.now()
            setPicked(null)
            s.run()
        }
        box.addEventListener('wheel', onWheel, { passive: false })
        return () => {
            sizing.disconnect()
            watch.disconnect()
            nearby.disconnect()
            box.removeEventListener('wheel', onWheel)
            cancelAnimationFrame(s.frame)
            s.frame = 0
        }
    }, [narrow, n, step, apart])

    // turn to album `i` (the short way round) and pick it
    const choose = (i) => {
        const s = m.current
        const now = Math.round(s.angle / step)
        const ahead = now + (mod(i - now + n / 2, n) - n / 2)
        s.target = ahead * step
        s.pick = true
        setPicked(null)
        setPlaying(false)
        if (still()) { s.angle = s.target; s.paint(); s.rest() } else { s.mode = 'snap'; s.run() }
    }

    const spin = () => {
        const s = m.current
        setPicked(null)
        setPlaying(false)
        s.pick = true
        if (still()) return choose(Math.floor(Math.random() * n))
        s.v = (spun[0] + Math.random() * (spun[1] - spun[0])) * step
        s.mode = 'free'
        s.run()
    }

    const onPointerDown = (event) => {
        if (event.button !== 0) return
        const s = m.current
        s.drag = { x: event.clientX, angle: s.angle, moved: 0, samples: [[performance.now(), s.angle]], cover: event.target.closest?.('[data-i]')?.dataset.i }
        s.mode = 'held'
        stage.current.setPointerCapture(event.pointerId)
        s.run()
    }
    const onPointerMove = (event) => {
        const s = m.current
        if (!s.drag) return
        const dx = (event.clientX - s.drag.x) / zoom()
        s.drag.moved = Math.max(s.drag.moved, Math.abs(dx))
        if (s.drag.moved > 4 && picked != null) { setPicked(null); setPlaying(false) }
        s.angle = s.drag.angle - dx * (step / (s.width * apart))
        const now = performance.now()
        s.drag.samples = [...s.drag.samples.filter(([t]) => now - t < 100), [now, s.angle]]
    }
    const onPointerUp = () => {
        const s = m.current
        const drag = s.drag
        if (!drag) return
        s.drag = null
        // a tap on a cover picks it
        if (drag.moved <= 4) {
            if (drag.cover != null) choose(Number(drag.cover))
            else { s.mode = still() ? 'held' : 'drift'; s.run() }
            return
        }
        const [t0, a0] = drag.samples[0]
        const [t1, a1] = drag.samples.at(-1)
        s.v = t1 > t0 ? ((a1 - a0) / (t1 - t0)) * 1000 : 0
        s.pick = Math.abs(s.v) > flung * step
        s.mode = still() ? 'snap' : 'free'
        if (still()) s.target = Math.round(s.angle / step) * step
        s.run()
    }

    const onKeyDown = (event) => {
        const s = m.current
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault()
            setPicked(null)
            setPlaying(false)
            s.target = (Math.round(s.angle / step) + (event.key === 'ArrowRight' ? 1 : -1)) * step
            if (still()) { s.angle = s.target; s.paint(); s.rest() } else { s.mode = 'snap'; s.run() }
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            choose(front)
        }
    }

    const album = picked != null ? albums[picked] : null
    return (
        <div className='flex flex-col items-center'>
            <div ref={stage} role='listbox' tabIndex={0} aria-label='Albums, on a wheel. Left and right arrows turn it, Enter picks one'
            aria-activedescendant={narrow != null ? `wheel-${front}` : undefined} onKeyDown={onKeyDown}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
            onPointerEnter={warmSpotify}
            className='relative isolate w-full cursor-grab touch-pan-y overflow-hidden outline-none select-none active:cursor-grabbing key-frame key-inside
            [--c:clamp(118px,16vw,240px)] [perspective:1100px] [perspective-origin:50%_30%]
            [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]'
            style={{ height: 'calc(var(--c) * 1.75)' }}>
                {narrow != null && albums.map((a, i) => {
                    const out = picked === i
                    return (
                        <div key={a.id} id={`wheel-${i}`} role='option' aria-selected={out} aria-label={`${a.name}, ${a.artist}`} data-i={i}
                        ref={(el) => { covers.current[i] = el }}
                        className='group absolute top-[18%] left-1/2 -ml-[calc(var(--c)/2)] size-(--c) will-change-transform'>
                            {/* the record, sliding out of the sleeve when picked (behind the sleeve, being first) */}
                            <span aria-hidden='true' className={`absolute inset-[4%] transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none
                            ${out ? 'translate-x-[58%]' : 'translate-x-0'}`}>
                                {out && <Record image={a.image} spinning={playing}/>}
                            </span>
                            {/* the back of the sleeve, for covers facing away: plain rather than the cover mirrored */}
                            <span aria-hidden='true' className='absolute inset-0 hidden rounded-sm bg-[#e4e4e8] opacity-(--o) group-data-[back=1]:block'/>
                            <span className={`absolute inset-0 overflow-hidden rounded-sm bg-step opacity-(--o) transition-shadow duration-500 group-data-[back=1]:hidden ${out ? 'shadow-lift' : 'shadow-object'}`}>
                                {loaded.has(i) && (
                                    <Image src={a.image} alt='' width={360} height={360} loading='eager' sizes='(min-width: 900px) 240px, 120px'
                                    draggable={false} className='size-full object-cover'/>
                                )}
                            </span>
                        </div>
                    )
                })}
            </div>

            {/* what's picked, or the button to spin */}
            <div aria-live='polite' className='mt-[clamp(8px,2vh,20px)] flex min-h-[7.5rem] w-full max-w-[26rem] flex-col items-center px-4 text-center'>
                {album ? (
                    <div key={album.id} className='flex w-full flex-col items-center [animation:rise_0.6s_cubic-bezier(0.22,1,0.36,1)_0.25s_both] motion-reduce:[animation:none]'>
                        <p className='text-[12px] leading-[1.4] text-muted'>You picked</p>
                        <p className='mt-0.5 text-[clamp(1.1rem,0.9rem+0.6vw,1.45rem)] leading-tight font-semibold tracking-[-0.02em] text-balance'>{album.name}</p>
                        <p className='mt-0.5 text-[13px] leading-[1.4] text-muted'>
                            {album.artist}{album.n > 0 && <> · {plays(album.n)}{album.ms > 0 && <>, {spent(album.ms)}</>}</>}
                        </p>
                        <div className='mt-3 flex items-baseline gap-x-4 text-[13px] leading-[1.4]'>
                            <button type='button' onClick={() => setPlaying((on) => !on)} className='cursor-pointer font-medium text-ink outline-none hover:text-blue-600'>
                                {playing ? 'Hide player' : 'Play ▸'}
                            </button>
                            {album.link && <a href={album.link} target='_blank' rel='noreferrer' className='text-muted outline-none hover:text-ink'>Open in Spotify ↗</a>}
                            <button type='button' onClick={spin} className='cursor-pointer text-muted outline-none hover:text-ink'>Spin again</button>
                        </div>
                        {playing && (
                            <div className='mt-3 w-full'>
                                <SpotifyPlayer uri={`spotify:album:${album.id}`} title={`Play ${album.name}`} playing/>
                            </div>
                        )}
                    </div>
                ) : (
                    <button type='button' onClick={spin}
                    className='mt-2 cursor-pointer rounded-full bg-ink px-5 py-2 text-[13px] leading-[1.4] font-medium text-ground outline-none transition-transform hover:scale-[1.03] active:scale-[0.98] key-frame'>
                        Spin
                    </button>
                )}
            </div>
        </div>
    )
}

export default AlbumWheel
