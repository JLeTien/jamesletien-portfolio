'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Dialog from './Dialog'
import { useReveal, reveal } from './useReveal'
import { Columns, Shares, Stat } from './ListeningCharts'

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

// The one filter on the page: which time range my most played songs, artists and albums (and the decades chart) are over.
const Over = ({ ranges, value, onChange }) => (
    <div role='group' aria-label='Most played over' className='flex flex-wrap items-baseline gap-x-3.5 gap-y-1 text-[12px] leading-[1.4]'>
        {ranges.map((range) => (
            <button key={range.key} type='button' aria-pressed={value === range.key} onClick={() => onChange(range.key)}
            className={`cursor-pointer rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600
            ${value === range.key ? 'text-ink underline decoration-blue-600 decoration-2 underline-offset-[5px]' : 'text-muted hover:text-ink'}`}>
                {range.label}
            </button>
        ))}
    </div>
)

// A small row: a 32px picture, a name with a line under it, and something either side.
const compactRow = 'group grid items-center gap-x-3 py-1.5 transition-colors hover:bg-step/50'
const Line = ({ title, sub }) => (
    <span className='min-w-0'>
        <span className={`block truncate ${underline}`}>{title}</span>
        {sub && <span className='block truncate text-muted'>{sub}</span>}
    </span>
)
const Rank = ({ n }) => <span className='text-right text-[12px] text-muted tabular-nums'>{n}</span>

// A list whose items fade up as they come into view. Give it a new `key` when its items change (another time range,
// or all of them shown) so it's made afresh and the new items fade in too; otherwise they would stay hidden.
const Revealing = ({ as: List = 'ul', className = '', children }) => {
    const ref = useReveal()
    return <List ref={ref} className={className}>{children}</List>
}

const sub = 'mb-1 border-b border-step pb-2 text-[12px] leading-[1.4] text-muted'

const none = <p className='py-2 text-[13px] leading-[1.4] text-muted'>Not enough listening yet.</p>
const list = 'text-[13px] leading-[1.35]'

// The last songs I played: the 10 most recent at first, all 50 when asked.
const Recent = ({ songs, now }) => {
    const [all, setAll] = useState(false)
    const shown = all ? songs : songs.slice(0, 10)
    return (
        <section aria-labelledby='listening-recent' className='min-w-0'>
            <Head id='listening-recent' title='Recently played'/>
            <Revealing key={shown.length} className={list}>
                {shown.map((song) => (
                    <li key={song.id} className={`border-b border-step ${reveal}`}>
                        <a href={song.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[32px_minmax(0,1fr)_auto]`}>
                            <Cover src={song.image} sizes='32px' lift={false}/>
                            <Line title={song.name} sub={names(song.artists)}/>
                            <span className='text-[12px] text-muted'><Ago time={song.played} now={now}/></span>
                        </a>
                    </li>
                ))}
            </Revealing>
            {songs.length > shown.length && (
                <button type='button' onClick={() => setAll(true)}
                className='mt-2 cursor-pointer text-[12px] leading-[1.4] text-muted transition-colors hover:text-ink'>
                    Show all {songs.length}
                </button>
            )}
        </section>
    )
}

// My ten most played songs over the chosen range.
const TopSongs = ({ songs, range }) => (
    <section aria-labelledby='listening-top' className='min-w-0'>
        <h3 id='listening-top' className={sub}>Songs</h3>
        {songs.length === 0 ? none : (
            <Revealing key={range} as='ol' className={list}>
                {songs.slice(0, 10).map((song, i) => (
                    <li key={song.id} className={`border-b border-step ${reveal}`}>
                        <a href={song.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[1.1rem_32px_minmax(0,1fr)]`}>
                            <Rank n={i + 1}/>
                            <Cover src={song.image} sizes='32px' lift={false}/>
                            <Line title={song.name} sub={names(song.artists)}/>
                        </a>
                    </li>
                ))}
            </Revealing>
        )}
    </section>
)

// My ten most played artists over the chosen range.
const Artists = ({ artists, range }) => (
    <section aria-labelledby='listening-artists' className='min-w-0'>
        <h3 id='listening-artists' className={sub}>Artists</h3>
        {artists.length === 0 ? none : (
            <Revealing key={range} as='ol' className={list}>
                {artists.map((artist, i) => (
                    <li key={artist.id} className={`border-b border-step ${reveal}`}>
                        {/* as tall as a song's row, which has two lines */}
                        <a href={artist.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[1.1rem_32px_minmax(0,1fr)]`}>
                            <Rank n={i + 1}/>
                            <Cover src={artist.image} sizes='32px' round lift={false}/>
                            <Line title={artist.name} sub={'\u00a0'}/>
                        </a>
                    </li>
                ))}
            </Revealing>
        )}
    </section>
)

// My most played albums over the chosen range. Spotify has no list of top albums, so these are the albums with the
// most of my top 50 songs on them (the higher a song ranks, the more it counts), at most six.
const topAlbums = (songs) => {
    const albums = new Map()
    songs.forEach((song, i) => {
        if (!song.albumId) return
        const album = albums.get(song.albumId) ?? { id: song.albumId, name: song.album, image: song.image, link: song.albumLink, artists: song.albumArtists, score: 0, songs: 0 }
        album.score += songs.length - i
        album.songs++
        albums.set(song.albumId, album)
    })
    return [...albums.values()].sort((a, b) => b.score - a.score).slice(0, 6)
}

const Albums = ({ songs, range }) => {
    const albums = topAlbums(songs)
    return (
        <section aria-labelledby='listening-albums' className='min-w-0'>
            <h3 id='listening-albums' className={sub}>Albums</h3>
            {albums.length === 0 ? none : (
                <Revealing key={range} as='ol' className='mt-3 grid grid-cols-3 gap-x-3 gap-y-4 min-[640px]:grid-cols-6'>
                    {albums.map((album, i) => (
                        <li key={album.id} className={reveal}>
                            <a href={album.link} target='_blank' rel='noreferrer' className='group block' title={`${album.name}, ${album.songs} of my top songs`}>
                                <Cover src={album.image} sizes='(min-width: 900px) 7vw, (min-width: 640px) 14vw, 30vw'/>
                                <span className='mt-2 line-clamp-2 text-[12px] leading-[1.35]'><span className='text-muted tabular-nums'>{i + 1}</span> <span className={underline}>{album.name}</span></span>
                                <span className='block truncate text-[12px] leading-[1.35] text-muted'>{album.artists.join(', ')}</span>
                            </a>
                        </li>
                    ))}
                </Revealing>
            )}
        </section>
    )
}

// Hours and minutes, like "2 h 41 m".
const duration = (ms) => {
    const minutes = Math.round(ms / 60000)
    return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} m` : `${minutes} m`
}

// "Listening hours" are read in my own time zone, wherever the visitor is.
const timeZone = 'Australia/Brisbane'
const hourOf = (time) => Number(new Intl.DateTimeFormat('en-AU', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(new Date(time)))
const hourName = (h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`
const monthName = (month) => new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))

// A few figures beside what I just played: how long the last 50 plays ran, how many artists they took in,
// how many songs I've liked and how many are in my playlists.
const Figures = ({ recent, liked, playlists }) => {
    const span = recent.length > 1 ? new Date(recent[0].played) - new Date(recent.at(-1).played) : 0
    const days = Math.max(1, Math.round(span / 86400000))
    const artists = new Set(recent.flatMap((song) => song.artists.map((artist) => artist.name))).size
    const inPlaylists = playlists.reduce((sum, playlist) => sum + playlist.total, 0)
    const since = liked.months.find((m) => m.n > 0)?.month.slice(0, 4)
    return (
        <div className='grid grid-cols-2 gap-x-[clamp(16px,2.4vw,40px)] gap-y-5 min-[900px]:grid-cols-4'>
            {recent.length > 0 && <Stat label={`Last ${recent.length} plays`} value={duration(recent.reduce((sum, song) => sum + (song.duration ?? 0), 0))} note={`over ${days === 1 ? 'a day' : `${days} days`}`}/>}
            {recent.length > 0 && <Stat label='Artists lately' value={artists} note={`in the last ${recent.length} plays`}/>}
            {liked.total > 0 && <Stat label='Liked songs' value={liked.total.toLocaleString('en-GB')} note={since && `since ${since}`}/>}
            {playlists.length > 0 && <Stat label='Playlists' value={playlists.length} note={`${inPlaylists.toLocaleString('en-GB')} songs`}/>}
        </div>
    )
}

// The four charts along the bottom of the top screen.
const Charts = ({ recent, liked, songs, range, ranges }) => {
    const hours = Array.from({ length: 24 }, (_, h) => ({ key: h, label: `${hourName(h)}–${hourName((h + 1) % 24)}`, value: 0 }))
    for (const song of recent) hours[hourOf(song.played)].value++
    const busiest = hours.reduce((a, b) => (b.value > a.value ? b : a), hours[0])

    const months = liked.months.slice(-24).map(({ month, n }) => ({ key: month, label: monthName(month), value: n }))
    const yearTicks = Object.fromEntries(months.filter((m) => m.key.endsWith('-01')).map((m) => [m.key, m.key.slice(0, 4)]))
    const bestMonth = months.reduce((a, b) => (b.value > a.value ? b : a), months[0] ?? { value: 0 })

    const decades = {}
    for (const song of songs) if (song.year) decades[Math.floor(song.year / 10) * 10] = (decades[Math.floor(song.year / 10) * 10] ?? 0) + 1
    const byDecade = Object.entries(decades).sort(([a], [b]) => b - a).slice(0, 5)
        .map(([decade, n]) => ({ key: decade, label: `${decade}s`, value: n }))

    const sources = [
        { key: 'playlist', label: 'Playlists' },
        { key: 'album', label: 'Albums' },
        { key: 'artist', label: 'Artist pages' },
        { key: null, label: 'Liked, search' },
    ].map((source) => ({ ...source, key: String(source.key), value: recent.filter((song) => (song.from ?? null) === source.key).length }))
        .filter((source) => source.value > 0)
        .sort((a, b) => b.value - a.value)

    const over = ranges.find((r) => r.key === range)?.label.toLowerCase()
    return (
        <div className='grid gap-x-[clamp(16px,2.4vw,40px)] gap-y-10 min-[640px]:grid-cols-2 min-[900px]:grid-cols-4'>
            {recent.length > 0 && (
                <Columns title='When I listen' unit={recent.length === 1 ? 'song' : 'songs'} data={hours}
                note={busiest.value > 0 ? `Most around ${hourName(busiest.key)}, from my last ${recent.length} plays` : null}
                ticks={{ 0: '12am', 6: '6am', 12: '12pm', 18: '6pm' }}/>
            )}
            {months.length > 0 && (
                <Columns title='Songs I’ve liked' unit='liked' data={months} ticks={yearTicks}
                note={`Each month for the last two years, most in ${bestMonth.label}`}/>
            )}
            {byDecade.length > 0 && <Shares title='Decades' note={`When my top 50 songs came out, ${over}`} rows={byDecade}/>}
            {sources.length > 0 && <Shares title='Where I press play' note={`My last ${recent.length} plays`} rows={sources}/>}
        </div>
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

// The Listening page, in two parts that the window settles on as you scroll (on wide screens; see globals.css).
// The first is a dashboard under `head` (the page title): on the left what's playing now (`hero`, see NowPlaying.jsx)
// and the songs I've played lately; on the right my most played songs, artists and albums, over a time range chosen
// at its top; along the bottom a few figures and charts. The second is my playlists. Breakpoints are written in px (min-[640px] rather than sm) so they sort correctly
// against min-[900px].
const Listening = ({ head, hero, recent, top, ranges, liked, playlists, profile }) => {
    const clock = useNow()
    const [range, setRange] = useState(ranges[0].key)

    // Settle on each part while this page is on screen (see .snap-parts in globals.css). The class comes off when
    // you leave: Next keeps the page hidden in the background, which runs this cleanup.
    useEffect(() => {
        document.documentElement.classList.add('snap-parts')
        return () => document.documentElement.classList.remove('snap-parts')
    }, [])
    const [open, setOpen] = useState(null)  // the playlist whose songs are showing, or null
    const songs = top.tracks[range] ?? []
    const artists = top.artists[range] ?? []
    const hasTop = Object.values(top.tracks).some((l) => l.length) || Object.values(top.artists).some((l) => l.length)

    if (recent.length === 0 && !hasTop && playlists.length === 0) {
        return (
            <>
                {head}
                <section aria-label='Listening' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
                    <p className='text-[13px] leading-[1.4] text-muted'>Spotify can’t be reached just now. Try again in a minute.</p>
                </section>
            </>
        )
    }

    return (
        <>
            <div data-snap className='pb-12'>
                {head}
                <section aria-label='Listening' className='px-[clamp(16px,5.5vw,88px)]'>
                    <div className='grid items-start gap-x-[clamp(24px,3.4vw,56px)] gap-y-12 min-[900px]:grid-cols-2'>
                        {/* on the left, what I'm listening to now and lately */}
                        <div className='grid min-w-0 content-start gap-7'>
                            {hero}
                            {recent.length > 0 && <Recent songs={recent} now={clock}/>}
                        </div>

                        {/* on the right, what I play most, over the range chosen at its top */}
                        {hasTop && (
                            <section aria-labelledby='listening-most' className='min-w-0'>
                                <Head id='listening-most' title='Most played'>
                                    <Over ranges={ranges} value={range} onChange={setRange}/>
                                </Head>
                                <div className='mt-4 grid gap-x-[clamp(16px,2.4vw,32px)] gap-y-8 min-[640px]:grid-cols-2'>
                                    <TopSongs songs={songs} range={range}/>
                                    <Artists artists={artists} range={range}/>
                                </div>
                                <div className='mt-7'><Albums songs={songs} range={range}/></div>
                            </section>
                        )}
                    </div>

                    {/* along the bottom, a few figures and charts */}
                    <div className='mt-14 grid gap-y-10 border-t border-step pt-8'>
                        <Figures recent={recent} liked={liked} playlists={playlists}/>
                        <Charts recent={recent} liked={liked} songs={songs} range={range} ranges={ranges}/>
                    </div>
                </section>
            </div>

            {playlists.length > 0 && (
                <section data-snap aria-labelledby='listening-playlists' className='px-[clamp(16px,5.5vw,88px)] pt-6 pb-16'>
                    <Head id='listening-playlists' title='Playlists' n={playlists.length}/>
                    <Playlists playlists={playlists} onOpen={setOpen}/>
                    {profile && (
                        <p className='mt-12 text-[13px] leading-[1.4]'>
                            <a href={profile} target='_blank' rel='noreferrer' className={quiet}>From my Spotify ↗</a>
                        </p>
                    )}
                </section>
            )}

            <PlaylistDetails playlist={open} onClose={() => setOpen(null)}/>
        </>
    )
}

export default Listening
