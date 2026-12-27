'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Dialog from './Dialog'
import { useReveal, reveal } from './useReveal'

// Spotify's covers and artist photos are square.
const square = { width: 640, height: 640 }

const underline = 'underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600'
export const quiet = 'text-muted transition-colors hover:text-ink'

// 222000 ms as "3:42".
export const length = (ms) => ms == null ? '' : `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

// How long ago a time was: "Just now", "12 min ago", "3 hr ago" (up to 12 hours), then "Yesterday" or "Today"
// by the visitor's calendar, then the day, like "19 Dec".
const ago = (time, now) => {
    const then = new Date(time)
    const minutes = Math.max(0, Math.floor((now - then.getTime()) / 60000))
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes} min ago`
    if (minutes < 12 * 60) return `${Math.floor(minutes / 60)} hr ago`
    const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(then).setHours(0, 0, 0, 0)) / 86400000)
    if (days === 0) return 'Today'
    if (days === 1) return 'Yesterday'
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(then)
}

// The time now, kept up to date every `every` ms. Null until the page is running in the browser, so the server
// and the browser draw the same thing first, and times like "12 min ago" are worked out in the visitor's own clock.
export const useNow = (every = 30000) => {
    const [now, setNow] = useState(null)
    useEffect(() => {
        const tick = () => setNow(Date.now())
        const first = setTimeout(tick, 0)
        const timer = setInterval(tick, every)
        return () => {
            clearTimeout(first)
            clearInterval(timer)
        }
    }, [every])
    return now
}

export const Ago = ({ time, now }) => <time dateTime={time} suppressHydrationWarning>{now ? ago(time, now) : ''}</time>

export const names = (artists) => artists.map((artist) => artist.name).join(', ')

// A cover or photo, which lifts a little when the link or button it sits in is hovered.
// With `eager` it loads straight away, for the large cover at the top of the page.
export const Cover = ({ src, sizes, round = false, lift = true, eager = false, className = '' }) => (
    <span className={`block overflow-hidden bg-step ${round ? 'rounded-full' : 'rounded-sm'}
    ${lift ? 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 motion-reduce:transition-none' : ''} ${className}`}>
        {src
            ? <Image src={src} alt='' {...square} sizes={sizes} loading={eager ? 'eager' : 'lazy'} className='aspect-square h-auto w-full object-cover'/>
            : <span className='block aspect-square'/>}
    </span>
)

// The count sits up by the label's top, like a footnote number (as on the Films page).
const Count = ({ n }) => <sup className='top-0 ml-[0.2em] text-[0.55em] leading-none font-medium tracking-normal text-muted tabular-nums'>{n}</sup>

const Heading = ({ id, children, n }) => (
    <h2 id={id} className='flex items-start text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]'>
        {children}{n != null && <Count n={n}/>}
    </h2>
)

// Songs one to a row: cover, name and artists, then (on wider screens) the album, a time and the length.
// `when` is the third column (when it was played, or its place in a playlist); each row links to the song on Spotify.
const rowGrid = 'grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[44px_minmax(0,1fr)_minmax(0,16rem)_6.5rem_3rem]'

const Songs = ({ songs, when }) => {
    const ref = useReveal()
    return (
        <div className='text-[13px] leading-[1.4]'>
            <p aria-hidden='true' className={`${rowGrid} hidden border-b border-step pb-2.5 text-muted sm:grid`}>
                <span/>
                <span>Song</span>
                <span>Album</span>
                <span>{when.label}</span>
                <span className='text-right'>Length</span>
            </p>
            <ul ref={ref}>
                {songs.map((song, i) => (
                    <li key={song.id} className={`border-b border-step ${reveal}`}>
                        <a href={song.link} target='_blank' rel='noreferrer'
                        className={`${rowGrid} group py-2.5 transition-colors hover:bg-step/50`}>
                            <Cover src={song.image} sizes='44px' lift={false}/>
                            <span className='min-w-0'>
                                <span className={`block truncate ${underline}`}>{song.name}</span>
                                <span className='mt-0.5 block truncate text-muted'>{names(song.artists)}</span>
                            </span>
                            <span className='hidden min-w-0 truncate text-muted sm:block'>{song.album}</span>
                            <span className='text-right text-muted sm:text-left'>{when.cell(song, i)}</span>
                            <span className='hidden text-right text-muted tabular-nums sm:block'>{length(song.duration)}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    )
}

// The last songs I played, the 20 most recent at first.
const Recent = ({ songs, now }) => {
    const [all, setAll] = useState(false)
    const shown = all ? songs : songs.slice(0, 20)
    return (
        <>
            {/* keyed by how many show, so the reveal replays for the new rows */}
            <Songs key={shown.length} songs={shown} when={{ label: 'Played', cell: (song) => <Ago time={song.played} now={now}/> }}/>
            {songs.length > shown.length && (
                <button type='button' onClick={() => setAll(true)}
                className='mt-6 cursor-pointer text-[13px] leading-[1.4] underline decoration-step decoration-1 underline-offset-[3px] transition-[text-decoration-color] hover:decoration-blue-600'>
                    Show all {songs.length}
                </button>
            )}
        </>
    )
}

// My ten most played songs and artists, over the last 4 weeks, 6 months or year.
const Top = ({ top, ranges }) => {
    const [range, setRange] = useState(ranges[0].key)
    const tracks = top.tracks[range] ?? []
    const artists = top.artists[range] ?? []
    const tracksRef = useReveal()
    const artistsRef = useReveal()
    return (
        <>
            <div role='group' aria-label='Over' className='mb-10 flex flex-wrap gap-x-5 gap-y-2 text-[13px] leading-[1.4]'>
                {ranges.map(({ key, label }) => (
                    <button key={key} type='button' aria-pressed={range === key} onClick={() => setRange(key)}
                    className={`cursor-pointer rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600
                    ${range === key ? 'text-ink underline decoration-blue-600 decoration-2 underline-offset-[5px]' : 'text-muted hover:text-ink'}`}>
                        {label}
                    </button>
                ))}
            </div>

            <div className='grid gap-x-[clamp(10px,1.4vw,22px)] gap-y-14 min-[900px]:grid-cols-[5fr_7fr]'>
                <div>
                    <h3 className='mb-4 text-[13px] leading-[1.4] font-medium'>Songs</h3>
                    {tracks.length === 0
                        ? <p className='text-[13px] leading-[1.4] text-muted'>Not enough listening yet.</p>
                        : <ol key={range} ref={tracksRef} className='text-[13px] leading-[1.4]'>
                            {tracks.map((song, i) => (
                                <li key={song.id} className={`border-b border-step first:border-t ${reveal}`}>
                                    <a href={song.link} target='_blank' rel='noreferrer'
                                    className='group grid grid-cols-[1.5rem_44px_minmax(0,1fr)] items-center gap-x-4 py-2.5 transition-colors hover:bg-step/50'>
                                        <span className='text-right text-muted tabular-nums'>{i + 1}</span>
                                        <Cover src={song.image} sizes='44px' lift={false}/>
                                        <span className='min-w-0'>
                                            <span className={`block truncate ${underline}`}>{song.name}</span>
                                            <span className='mt-0.5 block truncate text-muted'>{names(song.artists)}</span>
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ol>}
                </div>

                <div>
                    <h3 className='mb-4 text-[13px] leading-[1.4] font-medium'>Artists</h3>
                    {artists.length === 0
                        ? <p className='text-[13px] leading-[1.4] text-muted'>Not enough listening yet.</p>
                        : <ol key={range} ref={artistsRef} className='grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-5'>
                            {artists.map((artist, i) => (
                                <li key={artist.id} className={reveal}>
                                    <a href={artist.link} target='_blank' rel='noreferrer' className='group block text-center'>
                                        <Cover src={artist.image} sizes='(min-width: 900px) 10vw, (min-width: 640px) 18vw, 30vw' round/>
                                        <span className='mt-3 block text-[13px] leading-[1.35]'>
                                            <span className='text-muted tabular-nums'>{i + 1}</span> <span className={underline}>{artist.name}</span>
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ol>}
                </div>
            </div>
        </>
    )
}

const count = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`

// A playlist's covers, two to a row on phones, then four, then six; each opens the playlist's songs.
const Playlists = ({ playlists, onOpen }) => {
    const ref = useReveal()
    return (
        <ul ref={ref} className='flex flex-wrap items-start gap-x-[10px] gap-y-10 sm:gap-x-[var(--gap)] sm:[--gap:clamp(10px,1.4vw,22px)]'>
            {playlists.map((playlist) => (
                <li key={playlist.id} className={`w-[calc((100%-10px)/2)] sm:w-[calc((100%-3*var(--gap))/4)] lg:w-[calc((100%-5*var(--gap))/6)] ${reveal}`}>
                    <button type='button' onClick={() => onOpen(playlist)} aria-haspopup='dialog' className='group block w-full cursor-pointer text-left'>
                        <Cover src={playlist.image} sizes='(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 50vw'/>
                        <span className={`mt-3 line-clamp-2 text-[13px] leading-[1.35] ${underline}`}>{playlist.name}</span>
                        <span className='mt-1 block text-[12px] leading-[1.4] text-muted'>
                            {count(playlist.total)}{playlist.owner && <> · by {playlist.owner}</>}
                        </span>
                    </button>
                </li>
            ))}
        </ul>
    )
}

// A playlist in a dialog over the page: its cover, name and description, then its songs.
const PlaylistDetails = ({ playlist, onClose }) => (
    <Dialog open={!!playlist} onClose={onClose} labelledBy='playlist-title' className='w-[min(960px,calc(100vw-32px))]'>
        {playlist && (
            <div className='grid gap-y-8 p-6 sm:p-10'>
                <div className='grid items-end gap-x-8 gap-y-5 sm:grid-cols-[11rem_minmax(0,1fr)]'>
                    <div className='w-32 sm:w-full'>
                        <Cover src={playlist.image} sizes='(min-width: 640px) 176px, 128px' lift={false} className='shadow-[0_10px_30px_rgb(0_0_0/0.15)]'/>
                    </div>
                    <div className='min-w-0'>
                        <p className='text-[13px] leading-[1.4] text-muted'>{playlist.collaborative ? 'Shared playlist' : 'Playlist'}</p>
                        <h2 id='playlist-title' className='mt-2 pr-10 text-[clamp(1.5rem,1.1rem+1.3vw,2.25rem)] leading-[1.1] font-medium tracking-[-0.025em]'>{playlist.name}</h2>
                        {playlist.description && <p className='mt-3 max-w-[40rem] text-[15px] leading-[1.5] text-muted'>{playlist.description}</p>}
                        <p className='mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-[1.4]'>
                            <span>{count(playlist.total)}{playlist.owner && <> · by {playlist.owner}</>}</span>
                            <a href={playlist.link} target='_blank' rel='noreferrer' className={quiet}>Open in Spotify ↗</a>
                        </p>
                    </div>
                </div>

                {playlist.tracks.length > 0
                    ? <Songs songs={playlist.tracks} when={{ label: '#', cell: (song, i) => <span className='tabular-nums'>{i + 1}</span> }}/>
                    : <p className='text-[13px] leading-[1.4] text-muted'>No songs in it yet.</p>}
                {playlist.total > playlist.tracks.length && (
                    <p className='text-[13px] leading-[1.4]'>
                        <a href={playlist.link} target='_blank' rel='noreferrer' className={quiet}>
                            And {playlist.total - playlist.tracks.length} more on Spotify ↗
                        </a>
                    </p>
                )}
            </div>
        )}
    </Dialog>
)

// The Listening page: `hero` (what's playing now, see NowPlaying.jsx), then the songs I've played lately,
// what I have on repeat and my playlists.
// The tabs at the top scroll down to each part, and the one on screen is underlined.
const Listening = ({ hero, recent, top, ranges, playlists, profile }) => {
    const clock = useNow()
    const [inView, setInView] = useState('recent')
    const [open, setOpen] = useState(null)  // the playlist whose songs are showing, or null
    const refs = { recent: useRef(null), top: useRef(null), playlists: useRef(null) }

    const parts = [
        { key: 'recent', label: 'Recently played', n: recent.length },
        { key: 'top', label: 'On repeat' },
        { key: 'playlists', label: 'Playlists', n: playlists.length },
    ].filter(({ key }) => key !== 'recent' || recent.length > 0)
        .filter(({ key }) => key !== 'top' || Object.values(top.tracks).some((list) => list.length))
        .filter(({ key }) => key !== 'playlists' || playlists.length > 0)

    // A part counts as on screen once its top is past the middle of the window.
    useEffect(() => {
        const update = () => {
            const passed = Object.entries(refs).filter(([, ref]) => ref.current && ref.current.getBoundingClientRect().top < window.innerHeight / 2)
            setInView(passed.at(-1)?.[0] ?? 'recent')
        }
        update()
        window.addEventListener('scroll', update, { passive: true })
        window.addEventListener('resize', update)
        return () => {
            window.removeEventListener('scroll', update)
            window.removeEventListener('resize', update)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const jump = (event, key) => {
        event.preventDefault()
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        document.getElementById(`listening-${key}`)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    }

    if (parts.length === 0) {
        return (
            <section aria-label='Listening' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
                <p className='text-[13px] leading-[1.4] text-muted'>Spotify can’t be reached just now. Try again in a minute.</p>
            </section>
        )
    }

    const part = (key, title, children) => parts.some((p) => p.key === key) && (
        <section ref={refs[key]} id={`listening-${key}`} aria-labelledby={`listening-${key}-title`}
        className='mt-20 scroll-mt-[84px] border-t border-step pt-10 first-of-type:mt-0'>
            <div className='mb-8'>
                <Heading id={`listening-${key}-title`} n={parts.find((p) => p.key === key).n}>{title}</Heading>
            </div>
            {children}
        </section>
    )

    return (
        <section aria-label='Listening' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
            {hero}

            <nav aria-label='Listening' className='mb-16 flex flex-wrap gap-x-[clamp(18px,2vw,28px)] gap-y-2 text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]'>
                {parts.map(({ key, label, n }) => {
                    const active = inView === key
                    return (
                        <a key={key} href={`#listening-${key}`} onClick={(event) => jump(event, key)} aria-current={active ? 'location' : undefined}
                        className={`flex items-start transition-colors hover:text-ink ${active ? 'text-ink' : 'text-muted'}`}>
                            <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-[5px]' : ''}>{label}</span>
                            {n != null && <Count n={n}/>}
                        </a>
                    )
                })}
            </nav>

            <div>
                {part('recent', 'Recently played', <Recent songs={recent} now={clock}/>)}
                {part('top', 'On repeat', <Top top={top} ranges={ranges}/>)}
                {part('playlists', 'Playlists', <Playlists playlists={playlists} onOpen={setOpen}/>)}
            </div>

            {profile && (
                <p className='mt-20 text-[13px] leading-[1.4]'>
                    <a href={profile} target='_blank' rel='noreferrer' className={quiet}>From my Spotify ↗</a>
                </p>
            )}

            <PlaylistDetails playlist={open} onClose={() => setOpen(null)}/>
        </section>
    )
}

export default Listening
