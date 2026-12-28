'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Ago, Cover, length, names, useNow } from './Listening'
import SpotifyPlayer, { warmSpotify } from './SpotifyPlayer'

// The colour of a cover, for the wash behind the top of the Listening page: a small copy of it (from the site's own
// image service, so the browser lets the page read its pixels), averaged with the more colourful pixels counting
// most, then made a soft mid-tone so any cover gives a gentle wash. Calls back with a CSS colour.
const tintOf = (src, done) => {
    const img = new window.Image()
    img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 16
        const context = canvas.getContext('2d', { willReadFrequently: true })
        context.drawImage(img, 0, 0, 16, 16)
        const { data } = context.getImageData(0, 0, 16, 16)
        let r = 0, g = 0, b = 0, sum = 0
        for (let i = 0; i < data.length; i += 4) {
            const [pr, pg, pb] = [data[i], data[i + 1], data[i + 2]]
            const weight = 0.05 + (Math.max(pr, pg, pb) - Math.min(pr, pg, pb)) / 255   // how colourful
            r += pr * weight; g += pg * weight; b += pb * weight; sum += weight
        }
        const hue = (rgb) => {
            const [x, y, z] = rgb.map((v) => v / 255)
            const max = Math.max(x, y, z), min = Math.min(x, y, z), d = max - min
            if (!d) return [0, 0]
            const h = max === x ? ((y - z) / d) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4
            return [Math.round(h * 60 + 360) % 360, d / (1 - Math.abs(max + min - 1))]
        }
        const [h, sat] = hue([r / sum, g / sum, b / sum])
        done(`hsl(${h} ${Math.round(Math.min(80, Math.max(25, sat * 100)))}% 58%)`)
    }
    img.src = `/_next/image?url=${encodeURIComponent(src)}&w=32&q=75`
}

// A record: black vinyl with fine grooves, the cover as its label and a hole in the middle; it turns while
// `spinning`. The light on it stays put while it turns, as a real one's would.
const Record = ({ image, spinning }) => (
    <span className='relative block size-full rounded-full shadow-[0_8px_24px_rgb(0_0_0/0.4)]'>
        <span className={`absolute inset-0 rounded-full [animation:spin_3.6s_linear_infinite] motion-reduce:[animation:none] ${spinning ? '' : '[animation-play-state:paused]'}`}
        style={{ background: 'repeating-radial-gradient(circle, #121212 0 1.2px, #1d1d1d 1.2px 2.6px)' }}>
            <span className='absolute inset-[32%] overflow-hidden rounded-full bg-step'>
                {image && <Image src={image} alt='' width={120} height={120} sizes='60px' className='size-full object-cover'/>}
            </span>
            <span className='absolute top-1/2 left-1/2 size-[5%] -translate-1/2 rounded-full bg-[#0b0b0b]'/>
        </span>
        <span className='pointer-events-none absolute inset-0 rounded-full'
        style={{ background: 'conic-gradient(from 20deg, transparent 0 8%, rgb(255 255 255 / 0.13) 14%, transparent 22% 55%, rgb(255 255 255 / 0.09) 62%, transparent 70%)' }}/>
    </span>
)

// What I'm playing right now, as a card: its cover and the song, with how far through it is; when nothing is, the last
// song I played.
// It asks the site again every 30 seconds while the page is open (and on screen), so it follows along as songs change.
const NowPlaying = ({ initial, last }) => {
    const [now, setNow] = useState(initial)
    // Spotify's player under the card: 'off', 'ready' (made out of sight, so it opens at once) or 'on' (open and
    // playing). `uri` is the song it was made for, so it carries on with that one when the next song comes up.
    const [player, setPlayer] = useState('off')
    const [uri, setUri] = useState(null)
    const [heard, setHeard] = useState(false)  // whether that player is playing for the visitor
    const clock = useNow(1000)

    // the page's wash takes the colour of the cover showing, and goes when the page does
    const image = (now?.track ?? last)?.image
    useEffect(() => {
        if (!image) return
        let gone = false
        tintOf(image, (colour) => { if (!gone) document.documentElement.style.setProperty('--tint', colour) })
        return () => { gone = true }
    }, [image])
    useEffect(() => () => document.documentElement.style.removeProperty('--tint'), [])

    useEffect(() => {
        const check = () => document.visibilityState === 'visible' && fetch('/api/spotify/now')
            .then((response) => response.ok ? response.json() : undefined)
            .then((answer) => answer !== undefined && setNow(answer))
            .catch(() => {})
        const timer = setInterval(check, 30000)
        document.addEventListener('visibilitychange', check)
        return () => {
            clearInterval(timer)
            document.removeEventListener('visibilitychange', check)
        }
    }, [])

    const track = now?.track ?? last
    if (!track) return null
    warmSpotify()
    const trackUri = track.link && `spotify:${track.link.includes('/episode/') ? 'episode' : 'track'}:${track.link.split('/').pop().split('?')[0]}`
    // pointing at Play gets the player ready; pressing it opens it and starts the song
    const ready = () => { if (player === 'off' && trackUri) { setUri(trackUri); setPlayer('ready') } }
    const press = () => {
        if (player === 'on') return setPlayer('ready')
        if (uri !== trackUri) setUri(trackUri)
        setPlayer('on')
    }
    const progress = now?.track && clock
        ? Math.min(now.progress + (now.playing ? clock - now.at : 0), track.duration ?? Infinity)
        : null

    // the record comes out and turns while music plays: on my Spotify, or in the player here for whoever's visiting
    const turning = !!now?.playing || (player === 'on' && heard)

    return (
        // a card across the column, its cover blurred behind it, darkened so the white type reads on any cover
        <article aria-labelledby='listening-now' className='relative isolate overflow-hidden rounded-2xl bg-ink text-white'>
            {track.image && (
                <Image src={track.image} alt='' fill sizes='(min-width: 900px) 45vw, 100vw' loading='eager' aria-hidden='true'
                className='-z-10 scale-125 object-cover blur-2xl saturate-150'/>
            )}
            <span aria-hidden='true' className='absolute inset-0 -z-10 bg-black/45'/>
            <div className='grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-[clamp(16px,2vw,24px)] p-[clamp(12px,1.3vw,18px)]'>
                {/* the cover, with its record behind it: out further and turning while it plays, tucked back when it stops */}
                <div className='relative w-[calc(var(--c)*1.5)] [--c:clamp(7rem,28vw,9rem)] min-[900px]:[--c:clamp(10.5rem,14vw,15rem)]'>
                    <span aria-hidden='true' className={`absolute top-[4%] left-0 size-[calc(var(--c)*0.92)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]
                    motion-reduce:transition-none ${turning ? 'translate-x-[calc(var(--c)*0.56)]' : 'translate-x-[calc(var(--c)*0.4)]'}`}>
                        <Record image={track.image} spinning={turning}/>
                    </span>
                    <a href={track.link} target='_blank' rel='noreferrer' aria-label={`${track.name} on Spotify`}
                    className='group key-frame key-light relative block w-[var(--c)]'>
                        <Cover src={track.image} sizes='(min-width: 900px) 15vw, 28vw' eager lift={false}
                        className='shadow-[0_10px_30px_rgb(0_0_0/0.35)] transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:shadow-[0_18px_40px_rgb(0_0_0/0.45)] motion-reduce:transition-none'/>
                    </a>
                </div>
                <div className='grid min-w-0 gap-2'>
                    <p className='inline-flex items-center gap-2 text-[12px] leading-[1.4] text-white/75'>
                        {now?.track
                            ? <>
                                <span aria-hidden='true' className={`size-1.5 rounded-full bg-white ${now.playing ? 'animate-pulse motion-reduce:animate-none' : 'opacity-50'}`}/>
                                {now.playing ? 'Now playing' : 'Paused'}
                            </>
                            : <span>Last played <Ago time={last.played} now={clock}/></span>}
                    </p>
                    <div className='grid min-w-0 gap-1'>
                        <h2 id='listening-now' className='truncate text-[clamp(1.25rem,1.05rem+0.6vw,1.6rem)] leading-[1.15] font-medium tracking-[-0.025em]'>{track.name}</h2>
                        <p className='truncate text-[14px] leading-[1.4] text-white/75'>
                            {names(track.artists)}{track.album && <> · {track.album}</>}
                        </p>
                    </div>
                    {progress != null && track.duration && (
                        <div className='grid max-w-[22rem] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-[11px] leading-none text-white/75 tabular-nums'>
                            <span>{length(progress)}</span>
                            <span role='progressbar' aria-label='Played so far' aria-valuemin={0} aria-valuemax={track.duration} aria-valuenow={Math.round(progress)}
                            className='block h-[3px] overflow-hidden rounded-full bg-white/25'>
                                <span className='block h-full rounded-full bg-white transition-[width] duration-1000 ease-linear motion-reduce:transition-none'
                                style={{ width: `${(progress / track.duration) * 100}%` }}/>
                            </span>
                            <span>{length(track.duration)}</span>
                        </div>
                    )}
                    <p className='flex flex-wrap gap-x-4 gap-y-1 pointer-coarse:gap-y-3 text-[12px] leading-[1.4]'>
                        {track.link && (
                            <button type='button' onClick={press} onPointerEnter={ready} onFocus={ready} aria-expanded={player === 'on'}
                            className='tap key-light cursor-pointer text-white transition-colors hover:text-white/75'>{player === 'on' ? 'Hide player' : 'Play ▸'}</button>
                        )}
                        <a href={track.link} target='_blank' rel='noreferrer' className='tap key-light text-white/75 transition-colors hover:text-white'>Open in Spotify ↗</a>
                    </p>
                </div>
            </div>
            {player !== 'off' && uri && (
                // out of sight (and out of reach) until it's opened
                <div inert={player !== 'on'} aria-hidden={player !== 'on'}
                className={player === 'on' ? 'px-[clamp(12px,1.3vw,18px)] pb-[clamp(12px,1.3vw,18px)]' : 'h-0 overflow-hidden'}>
                    <SpotifyPlayer uri={uri} title={`Play ${track.name}`} playing={player === 'on'} onPlay={setHeard}/>
                </div>
            )}
        </article>
    )
}

export default NowPlaying
