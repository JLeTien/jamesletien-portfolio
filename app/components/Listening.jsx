'use client'

import { useEffect, useState } from 'react'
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

// A part's name, with how many are in it and any controls on the right, over a hairline.
const Head = ({ id, title, n, children }) => (
    <div className='mb-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-step pb-2.5'>
        <h2 id={id} className='text-[13px] leading-[1.4] font-medium'>
            {title}{n != null && <span className='ml-1.5 font-normal text-muted tabular-nums'>{n}</span>}
        </h2>
        {children}
    </div>
)

// Which time range top songs or artists are over, as a row of small buttons; `short` uses the shorter names.
const Over = ({ ranges, value, onChange, short = false }) => (
    <div role='group' aria-label='Over' className='flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] leading-[1.4]'>
        {ranges.map((range) => (
            <button key={range.key} type='button' aria-pressed={value === range.key} onClick={() => onChange(range.key)}
            aria-label={range.label} title={range.label}
            className={`cursor-pointer rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600
            ${value === range.key ? 'text-ink underline decoration-blue-600 decoration-2 underline-offset-[4px]' : 'text-muted hover:text-ink'}`}>
                {short ? range.short : range.label}
            </button>
        ))}
    </div>
)

// A small row: `lead` (a number, or nothing), a 36px picture, a name with a line under it, and something on the right.
const compactRow = 'group grid items-center gap-x-3 py-2 transition-colors hover:bg-step/50'
const Line = ({ title, sub }) => (
    <span className='min-w-0'>
        <span className={`block truncate ${underline}`}>{title}</span>
        {sub && <span className='mt-0.5 block truncate text-muted'>{sub}</span>}
    </span>
)

// A list whose items fade up as they come into view. Give it a new `key` when its items change (another time range,
// or all of them shown) so it's made afresh and the new items fade in too; otherwise they would stay hidden.
const Revealing = ({ as: List = 'ul', className = '', children }) => {
    const ref = useReveal()
    return <List ref={ref} className={className}>{children}</List>
}

const none = <p className='py-2 text-[13px] leading-[1.4] text-muted'>Not enough listening yet.</p>

// The last songs I played, beside what's playing: the 8 most recent at first, all 50 when asked.
const Recent = ({ songs, now }) => {
    const [all, setAll] = useState(false)
    const shown = all ? songs : songs.slice(0, 8)
    return (
        <section aria-labelledby='listening-recent' className='min-w-0'>
            <Head id='listening-recent' title='Recently played'/>
            {/* keyed by how many show, so the reveal replays for the new rows */}
            <Revealing key={shown.length} className='text-[13px] leading-[1.35]'>
                {shown.map((song) => (
                    <li key={song.id} className={`border-b border-step ${reveal}`}>
                        <a href={song.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[36px_minmax(0,1fr)_auto]`}>
                            <Cover src={song.image} sizes='36px' lift={false}/>
                            <Line title={song.name} sub={names(song.artists)}/>
                            <span className='text-[12px] text-muted'><Ago time={song.played} now={now}/></span>
                        </a>
                    </li>
                ))}
            </Revealing>
            {songs.length > shown.length && (
                <button type='button' onClick={() => setAll(true)}
                className='mt-3 cursor-pointer text-[13px] leading-[1.4] text-muted transition-colors hover:text-ink'>
                    Show all {songs.length}
                </button>
            )}
        </section>
    )
}

// My ten most played artists, beside what I've played lately.
const Artists = ({ artists, ranges }) => {
    const [range, setRange] = useState(ranges[0].key)
    const shown = artists[range] ?? []
    return (
        <section aria-labelledby='listening-artists' className='min-w-0'>
            <Head id='listening-artists' title='Top artists'>
                <Over ranges={ranges} value={range} onChange={setRange} short/>
            </Head>
            {shown.length === 0 ? none : (
                <Revealing key={range} as='ol' className='text-[13px] leading-[1.35] min-[640px]:grid min-[640px]:grid-cols-2 min-[640px]:gap-x-[clamp(16px,2.4vw,40px)] min-[900px]:block'>
                    {shown.map((artist, i) => (
                        <li key={artist.id} className={`border-b border-step ${reveal}`}>
                            <a href={artist.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[1.1rem_36px_minmax(0,1fr)]`}>
                                <span className='text-right text-[12px] text-muted tabular-nums'>{i + 1}</span>
                                <Cover src={artist.image} sizes='36px' round lift={false}/>
                                <Line title={artist.name}/>
                            </a>
                        </li>
                    ))}
                </Revealing>
            )}
        </section>
    )
}

// My ten most played songs, in two columns of five on wider screens, over the last 4 weeks, 6 months or year.
const TopSongs = ({ tracks, ranges }) => {
    const [range, setRange] = useState(ranges[0].key)
    const shown = tracks[range] ?? []
    return (
        <section aria-labelledby='listening-top' className='mt-16'>
            <Head id='listening-top' title='On repeat'>
                <Over ranges={ranges} value={range} onChange={setRange}/>
            </Head>
            {shown.length === 0 ? none : (
                <Revealing key={range} as='ol'
                className='text-[13px] leading-[1.35] sm:grid sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-5 sm:gap-x-[clamp(16px,2.4vw,40px)]'>
                    {shown.map((song, i) => (
                        <li key={song.id} className={`border-b border-step ${reveal}`}>
                            <a href={song.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[1.1rem_36px_minmax(0,1fr)_auto]`}>
                                <span className='text-right text-[12px] text-muted tabular-nums'>{i + 1}</span>
                                <Cover src={song.image} sizes='36px' lift={false}/>
                                <Line title={song.name} sub={names(song.artists)}/>
                                <span className='hidden text-[12px] text-muted tabular-nums sm:block'>{length(song.duration)}</span>
                            </a>
                        </li>
                    ))}
                </Revealing>
            )}
        </section>
    )
}

const count = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`

// A playlist's covers, two to a row on phones, then four, then six; each opens the playlist's songs.
const Playlists = ({ playlists, onOpen }) => {
    const ref = useReveal()
    return (
        <ul ref={ref} className='mt-5 flex flex-wrap items-start gap-x-[10px] gap-y-8 sm:gap-x-[var(--gap)] sm:[--gap:clamp(10px,1.4vw,22px)]'>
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

// (Breakpoints here are written in px, min-[640px] rather than sm, so they sort correctly against min-[900px].)
// The Listening page. Across the top: `hero` (what's playing now, see NowPlaying.jsx), the songs I've played lately
// and my top artists, side by side on wide screens. Below them, what I have on repeat, then my playlists.
const Listening = ({ hero, recent, top, ranges, playlists, profile }) => {
    const clock = useNow()
    const [open, setOpen] = useState(null)  // the playlist whose songs are showing, or null
    const hasTop = Object.values(top.tracks).some((list) => list.length)

    if (recent.length === 0 && !hasTop && playlists.length === 0) {
        return (
            <section aria-label='Listening' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
                <p className='text-[13px] leading-[1.4] text-muted'>Spotify can’t be reached just now. Try again in a minute.</p>
            </section>
        )
    }

    return (
        <section aria-label='Listening' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
            <div className='grid items-start gap-x-[clamp(16px,2.4vw,40px)] gap-y-12 min-[640px]:grid-cols-2 min-[900px]:grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)]'>
                {hero}
                {recent.length > 0 && <Recent songs={recent} now={clock}/>}
                {Object.values(top.artists).some((list) => list.length) && (
                    <div className='min-[640px]:col-span-2 min-[900px]:col-span-1'><Artists artists={top.artists} ranges={ranges}/></div>
                )}
            </div>

            {hasTop && <TopSongs tracks={top.tracks} ranges={ranges}/>}

            {playlists.length > 0 && (
                <section aria-labelledby='listening-playlists' className='mt-16'>
                    <Head id='listening-playlists' title='Playlists' n={playlists.length}/>
                    <Playlists playlists={playlists} onOpen={setOpen}/>
                </section>
            )}

            {profile && (
                <p className='mt-16 text-[13px] leading-[1.4]'>
                    <a href={profile} target='_blank' rel='noreferrer' className={quiet}>From my Spotify ↗</a>
                </p>
            )}

            <PlaylistDetails playlist={open} onClose={() => setOpen(null)}/>
        </section>
    )
}

export default Listening
