'use client'

import { useEffect, useState } from 'react'
import { Ago, Cover, length, names, quiet, useNow } from './Listening'

// What I'm playing right now: its cover, then the song, with how far through it is; when nothing is, the last song I played.
// It asks the site again every 30 seconds while the page is open (and on screen), so it follows along as songs change.
const NowPlaying = ({ initial, last }) => {
    const [now, setNow] = useState(initial)
    const clock = useNow(1000)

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
    const progress = now?.track && clock
        ? Math.min(now.progress + (now.playing ? clock - now.at : 0), track.duration ?? Infinity)
        : null

    return (
        <article aria-labelledby='listening-now' className='grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-[clamp(16px,2vw,28px)]'>
            <a href={track.link} target='_blank' rel='noreferrer' aria-label={`${track.name} on Spotify`}
            className='group block w-[clamp(7.5rem,30vw,9rem)] min-[900px]:w-[clamp(9rem,11vw,11.5rem)]'>
                <Cover src={track.image} sizes='(min-width: 900px) 12vw, 30vw' eager className='shadow-[0_10px_30px_rgb(0_0_0/0.12)]'/>
            </a>
            <div className='grid gap-2.5'>
                <p className='inline-flex items-center gap-2 text-[13px] leading-[1.4]'>
                    {now?.track
                        ? <>
                            <span aria-hidden='true' className={`size-1.5 rounded-full bg-blue-600 ${now.playing ? 'animate-pulse motion-reduce:animate-none' : 'opacity-40'}`}/>
                            {now.playing ? 'Now playing' : 'Paused'}
                        </>
                        : <span className='text-muted'>Last played <Ago time={last.played} now={clock}/></span>}
                </p>
                <div className='grid gap-1.5'>
                    <h2 id='listening-now' className='text-[clamp(1.25rem,1.05rem+0.6vw,1.6rem)] leading-[1.1] font-medium tracking-[-0.025em]'>{track.name}</h2>
                    <p className='text-[15px] leading-[1.4] text-muted'>
                        {names(track.artists)}{track.album && <> · {track.album}</>}
                    </p>
                </div>
                {progress != null && track.duration && (
                    <div className='grid max-w-[22rem] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-[12px] leading-none text-muted tabular-nums'>
                        <span>{length(progress)}</span>
                        <span role='progressbar' aria-label='Played so far' aria-valuemin={0} aria-valuemax={track.duration} aria-valuenow={Math.round(progress)}
                        className='block h-[3px] overflow-hidden rounded-full bg-step'>
                            <span className='block h-full rounded-full bg-ink transition-[width] duration-1000 ease-linear motion-reduce:transition-none'
                            style={{ width: `${(progress / track.duration) * 100}%` }}/>
                        </span>
                        <span>{length(track.duration)}</span>
                    </div>
                )}
                <p className='text-[13px] leading-[1.4]'>
                    <a href={track.link} target='_blank' rel='noreferrer' className={quiet}>Play on Spotify ↗</a>
                </p>
            </div>
        </article>
    )
}

export default NowPlaying
