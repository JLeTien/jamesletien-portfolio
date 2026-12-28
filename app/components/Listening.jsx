'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Dialog from './Dialog'
import { useReveal, reveal } from './useReveal'
import { useSectionLock } from './useSectionLock'
import { Card, DayGrid, SunArc, spent } from './ListeningCharts'
import AlbumWheel, { phone } from './AlbumWheel'
import Discover from './Discover'

// Spotify's covers and artist photos are square.
const square = { width: 640, height: 640 }

// The same underline as the site's other links. The names are cut to one line, which clips anything below the text,
// so the padding (taken back by the margin) makes room for it, on every row.
const underline = 'pb-[6px] -mb-[6px] underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600'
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

// Spotify's own player for a song, episode or playlist (`kind`), inside the page. Anyone can play it: visitors signed
// in to Spotify hear the whole thing, others a preview. 152px tall shows the cover; 80px is a slim bar.
export const Embed = ({ kind, id, title, height = 152 }) => (
    <iframe title={title} src={`https://open.spotify.com/embed/${kind}/${id}?utm_source=generator`} width='100%' height={height}
    loading='lazy' allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture' className='block rounded-xl border-0'/>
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
const Head = ({ id, title, n, note, children }) => (
    <div className='mb-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-step pb-2.5'>
        <h2 id={id} className='text-[13px] leading-[1.4] font-medium'>
            {title}{n != null && <span className='ml-1.5 font-normal text-muted tabular-nums'>{n}</span>}{note}
        </h2>
        {children}
    </div>
)

// The one filter on the page: which time range my most played songs, artists and albums are over.
const Over = ({ ranges, value, onChange }) => (
    <div role='group' aria-label='Most played over' className='flex flex-wrap items-baseline gap-x-3.5 gap-y-1 text-[12px] leading-[1.4]'>
        {ranges.map((range) => (
            <button key={range.key} type='button' aria-pressed={value === range.key} onClick={() => onChange(range.key)}
            className={`tap cursor-pointer rounded-sm transition-colors outline-none
            ${value === range.key ? 'text-ink underline decoration-blue-600 decoration-2 underline-offset-[5px]' : 'text-muted hover:text-ink'}`}>
                {range.label}
            </button>
        ))}
    </div>
)

// A small row: a 32px picture, a name with a line under it, and something either side.
const compactRow = 'group grid items-center gap-x-3 py-1 transition-colors hover:bg-step/50'
const Line = ({ title, sub }) => (
    <span className='min-w-0'>
        <span className={`block truncate ${underline}`}>{title}</span>
        {sub && <span className='block truncate text-muted'>{sub}</span>}
    </span>
)
const Rank = ({ n }) => <span className='text-right text-[12px] text-muted tabular-nums'>{n}</span>

// The range each one is compared with, to see what's rising: the next longer one (the year has nothing longer).
const longer = { short_term: 'medium_term', medium_term: 'long_term' }
// A song is the same song on another release (a single, then the album), so it's matched by name and first artist.
const songKey = (song) => `${song.name}|${song.artists[0]?.name ?? ''}`.toLowerCase()

// How far one has moved against the longer range: up (▲ and how many places), down (▼), or new to the top 50.
// Nothing when it's where it was, or when there's nothing to compare with.
const Move = ({ was, now, than }) => {
    if (was === undefined || was === now) return <span/>
    if (was === null) return <span title={`Not in my top 50 over the last ${than}`} className='text-[11px] leading-none font-medium text-blue-600'>New</span>
    const up = was > now
    return (
        <span title={`${up ? 'Up' : 'Down'} from no. ${was} over the last ${than}`}
        className={`text-[11px] leading-none tabular-nums ${up ? 'text-ink' : 'text-muted'}`}>
            <span aria-hidden='true'>{up ? '▲' : '▼'}</span>
            <span className='sr-only'>{up ? 'up' : 'down'} </span>{Math.abs(was - now)}
        </span>
    )
}

// Each one's place over the longer range: a function from one to its place (from 1), null if it isn't in the top 50,
// undefined if there's no longer range.
const places = (list, key) => {
    if (!list?.length) return () => undefined
    const at = new Map(list.map((one, i) => [key(one), i + 1]))
    return (one) => at.get(key(one)) ?? null
}

// A list whose items fade up as they come into view. Give it a new `key` when its items change (another time range,
// or more of them) so it's made afresh and the new items fade in too; otherwise they would stay hidden.
const Revealing = ({ as: List = 'ul', className = '', children }) => {
    const ref = useReveal()
    return <List ref={ref} className={className}>{children}</List>
}

const sub = 'mb-1 border-b border-step pb-2 text-[12px] leading-[1.4] text-muted'

const none = <p className='py-2 text-[13px] leading-[1.4] text-muted'>Not enough listening yet.</p>
const listText = 'text-[13px] leading-[1.35]'

// The last songs I played, or the last I liked (a switch at the top), all of them, in a list that fills the rest of
// its column and scrolls on its own; its foot fades away, to show there's more below. On wide screens its height comes
// from the column beside it: size containment means its songs add no height to the column, and flex-1 stretches it
// to fill what's left, so it always ends level with Most played. On narrower screens it's a fixed height.
// How long ago my plays were read from Spotify before it's worth saying so: they're read every couple of minutes
// while it can be reached, and the page is rebuilt every few.
const late = 15 * 60 * 1000

// When Spotify can't be reached, what the plays shown are: as of when they were last read, or the plays kept.
const Updated = ({ at, now }) => {
    if (at === undefined || now == null || (at && now - at < late)) return null
    return (
        <span title='Spotify can’t be reached just now' className='ml-1.5 font-normal text-muted'>
            · {at ? <>updated <Ago time={new Date(at).toISOString()} now={now}/></> : 'from my saved plays'}
        </span>
    )
}

const Recent = ({ songs, liked, now, updated }) => {
    const [showing, setShowing] = useState('played')
    const list = showing === 'liked' && liked.length > 0 ? liked : songs
    const kinds = [['played', 'Played'], ...(liked.length > 0 ? [['liked', 'Liked']] : [])]
    return (
        <section aria-labelledby='listening-recent' className='flex min-h-0 min-w-0 flex-col min-[900px]:flex-1'>
            <Head id='listening-recent' title={showing === 'liked' ? 'Recently liked' : 'Recently played'} n={list.length}
            note={showing === 'played' && <Updated at={updated} now={now}/>}>
                {kinds.length > 1 && (
                    <div role='group' aria-label='Show' className='flex items-baseline gap-x-3.5 text-[12px] leading-[1.4]'>
                        {kinds.map(([kind, label]) => (
                            <button key={kind} type='button' aria-pressed={showing === kind} onClick={() => setShowing(kind)}
                            className={`tap cursor-pointer rounded-sm transition-colors outline-none
                            ${showing === kind ? 'text-ink underline decoration-blue-600 decoration-2 underline-offset-[5px]' : 'text-muted hover:text-ink'}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                )}
            </Head>
            <div tabIndex={0} aria-label={`${showing === 'liked' ? 'Recently liked' : 'Recently played'}, scrolls`} data-own-scroll
            className='h-[22rem] overflow-y-auto overscroll-y-contain outline-none [scrollbar-width:none] key-frame key-inside
            [mask-image:linear-gradient(to_bottom,black_calc(100%-4rem),transparent)] min-[900px]:h-auto min-[900px]:flex-1 min-[900px]:[contain:size] [&::-webkit-scrollbar]:hidden'>
                <Revealing key={showing} className={`${listText} pb-12`}>
                    {list.map((song) => (
                        <li key={song.id} className={`border-b border-step ${reveal}`}>
                            <a href={song.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[32px_minmax(0,1fr)_auto]`}>
                                <Cover src={song.image} sizes='32px' lift={false}/>
                                <Line title={song.name} sub={names(song.artists)}/>
                                <span className='text-[12px] text-muted'><Ago time={song.liked ?? song.played} now={now}/></span>
                            </a>
                        </li>
                    ))}
                </Revealing>
            </div>
        </section>
    )
}

// The heading over a list, saying what its arrows compare: the range chosen (`over`) against the longer one (`than`).
const Sub = ({ id, title, over, than }) => (
    <h3 id={id} className={`${sub} flex items-baseline justify-between gap-3`}>
        {title}{than && <span className='text-[11px]'>▲▼ last {over} vs {than}</span>}
    </h3>
)

// My most played songs over the chosen range, the first `shown` of them, each with how it's moved (`was`, `than`).
const TopSongs = ({ songs, range, shown, was, over, than }) => (
    <section aria-labelledby='listening-top' className='min-w-0'>
        <Sub id='listening-top' title='Songs' over={over} than={than}/>
        {songs.length === 0 ? none : (
            <Revealing key={`${range}-${shown}`} as='ol' className={listText}>
                {songs.slice(0, shown).map((song, i) => (
                    <li key={song.id} className={`border-b border-step ${reveal}`}>
                        <a href={song.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[1.1rem_32px_minmax(0,1fr)_auto] pr-1`}>
                            <Rank n={i + 1}/>
                            <Cover src={song.image} sizes='32px' lift={false}/>
                            <Line title={song.name} sub={names(song.artists)}/>
                            <Move was={was(song)} now={i + 1} than={than}/>
                        </a>
                    </li>
                ))}
            </Revealing>
        )}
    </section>
)

// My most played artists over the chosen range, the first `shown` of them, each with how they've moved.
const Artists = ({ artists, range, shown, was, over, than }) => (
    <section aria-labelledby='listening-artists' className='min-w-0'>
        <Sub id='listening-artists' title='Artists' over={over} than={than}/>
        {artists.length === 0 ? none : (
            <Revealing key={`${range}-${shown}`} as='ol' className={listText}>
                {artists.slice(0, shown).map((artist, i) => (
                    <li key={artist.id} className={`border-b border-step ${reveal}`}>
                        {/* as tall as a song's row, which has two lines */}
                        <a href={artist.link} target='_blank' rel='noreferrer' className={`${compactRow} grid-cols-[1.1rem_32px_minmax(0,1fr)_auto] pr-1`}>
                            <Rank n={i + 1}/>
                            <Cover src={artist.image} sizes='32px' round lift={false}/>
                            <Line title={artist.name} sub={'\u00a0'}/>
                            <Move was={was(artist)} now={i + 1} than={than}/>
                        </a>
                    </li>
                ))}
            </Revealing>
        )}
    </section>
)

// How many songs and artists fit in the box `ref` (on wide screens, where it stretches to fill its column): as many
// whole rows as there's room for, from `least` to `most`. Its least height is set to fit `least` of them.
const useRows = (ref, least = 5, most = 10) => {
    const [rows, setRows] = useState(least)
    useEffect(() => {
        const box = ref.current
        if (!box) return
        const wide = window.matchMedia('(min-width: 900px)')
        const measure = () => {
            const list = box.querySelector('ol')
            const row = list?.firstElementChild
            if (!wide.matches || !row) { box.style.minHeight = ''; return setRows(least) }
            // in the window's px, so the site's zoom on wide screens cancels out
            const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1
            const top = list.getBoundingClientRect().top - box.getBoundingClientRect().top
            const height = row.getBoundingClientRect().height
            box.style.minHeight = `${(top + least * height) / zoom}px`
            setRows(Math.max(least, Math.min(most, Math.floor((box.getBoundingClientRect().height - top + 1) / height))))
        }
        const resize = new ResizeObserver(measure)
        resize.observe(box)
        wide.addEventListener('change', measure)
        return () => { resize.disconnect(); wide.removeEventListener('change', measure) }
    }, [ref, least, most])
    return rows
}

// My most played albums over the chosen range. Spotify has no list of top albums, so these are the albums with the
// most of my top 50 songs on them (the higher a song ranks, the more it counts), at most six.
const topAlbums = (songs) => {
    const albums = new Map()
    songs.forEach((song, i) => {
        if (!song.albumId) return
        const album = albums.get(song.albumId) ?? { id: song.albumId, name: song.album, image: song.image, link: song.albumLink, artists: song.albumArtists, year: song.year, score: 0, songs: 0 }
        album.score += songs.length - i
        album.songs++
        albums.set(song.albumId, album)
    })
    return [...albums.values()].sort((a, b) => b.score - a.score).slice(0, 6)
}

// The albums as a row of covers, nothing else. Pointing at one (or tabbing to it) brings up its details on a card beside
// it: on the right of the covers on the left, and on the left of the two at the end, so it stays on the page.
const Albums = ({ songs, range }) => {
    const albums = topAlbums(songs)
    return (
        <section aria-labelledby='listening-albums' className='min-w-0'>
            <h3 id='listening-albums' className={sub}>Albums</h3>
            {albums.length === 0 ? none : (
                <Revealing key={range} as='ol' className='mt-3 grid grid-cols-3 gap-[clamp(8px,1vw,14px)] min-[640px]:grid-cols-6'>
                    {albums.map((album, i) => (
                        <li key={album.id} className={`group/album relative hover:z-20 focus-within:z-20 ${reveal}`}>
                            <a href={album.link} target='_blank' rel='noreferrer' className='group block rounded-sm outline-none key-frame'
                            aria-label={`${i + 1}. ${album.name} by ${album.artists.join(', ')}, ${album.songs} of my top 50 songs`}>
                                <Cover src={album.image} sizes='(min-width: 900px) 8vw, 30vw'/>
                            </a>
                            <div aria-hidden='true'
                            className={`pointer-events-none invisible absolute top-0 w-[clamp(11rem,14vw,14rem)] translate-y-1 rounded-xl bg-white p-3 opacity-0 shadow-float
                            transition-[opacity,translate,visibility] duration-200 group-focus-within/album:visible group-focus-within/album:translate-y-0 group-focus-within/album:opacity-100
                            group-hover/album:visible group-hover/album:translate-y-0 group-hover/album:opacity-100 motion-reduce:transition-none
                            ${i % 3 === 2 || (i % 6 >= 4) ? 'right-[calc(100%+10px)]' : 'left-[calc(100%+10px)]'} max-[639px]:hidden`}>
                                <p className='text-[11px] leading-[1.4] text-muted tabular-nums'>No. {i + 1}{album.year && <> · {album.year}</>}</p>
                                <p className='mt-1 text-[14px] leading-[1.25] font-medium'>{album.name}</p>
                                <p className='mt-0.5 text-[12px] leading-[1.4] text-muted'>{album.artists.join(', ')}</p>
                                <p className='mt-2.5 border-t border-step pt-2 text-[12px] leading-[1.4]'>
                                    <span className='font-medium tabular-nums'>{album.songs}</span> of my top 50 songs
                                </p>
                            </div>
                        </li>
                    ))}
                </Revealing>
            )}
        </section>
    )
}

// The figures read plays in my own time zone, wherever the visitor is.
const timeZone = 'Australia/Brisbane'
const clockOf = (time) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: 'numeric', hourCycle: 'h23', timeZone })
        .formatToParts(new Date(time)).map(({ type, value }) => [type, Number(value)]))
    return { h: parts.hour, m: parts.minute }
}
const dayOf = (time) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(time))
const weekday = (day) => new Intl.DateTimeFormat('en-AU', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))

// Which part of the day an hour is in.
const partOf = (h) => h < 6 ? 'at night' : h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : 'in the evening'

// "1 hr 17 min", or "42 min".

// How many days back each range reaches.
const reach = { short_term: 28, medium_term: 182, long_term: 365 }
const shortDate = (time) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone }).format(new Date(time))

// The songs I played each day: how many, and for how long. Two sources: my last plays from Spotify (it keeps only the
// last 50), and every play kept since keeping began (`history`, see app/data/plays.js), taking whichever counted more.
// If a day is known only from Spotify's 50 and they reach back into it, it's only partly known: it says "at least".
// With history kept, the big number is the songs played over the range chosen at the top (or since keeping began, if
// that's more recent); without, it's today's.
// The songs and time each day, newest first: from Spotify's last plays, then each kept day, taking the kept count
// where it's as high. The oldest day of Spotify's 50, if not kept, is only partly known (`more`).
const daysOf = (recent, history) => {
    const byDay = new Map()
    for (const song of recent) {
        const day = dayOf(song.played)
        const d = byDay.get(day) ?? { day, n: 0, ms: 0, more: false }
        d.n++
        d.ms += song.duration ?? 0
        byDay.set(day, d)
    }
    const oldest = recent.length >= 50 && byDay.get(dayOf(recent.at(-1).played))
    if (oldest) oldest.more = true
    for (const [day, k] of Object.entries(history?.days ?? {})) {
        const d = byDay.get(day)
        if (!d) byDay.set(day, { day, ...k, more: false })
        else if (k.n >= d.n) Object.assign(d, k, { more: false })
    }
    return [...byDay.values()].sort((a, b) => b.day.localeCompare(a.day))
}

const Played = ({ recent, now, history, range, ranges }) => {
    const days = daysOf(recent, history)
    const today = dayOf(now ?? recent[0].played)
    const yesterday = dayOf(new Date(`${today}T12:00:00Z`).getTime() - 86400000)
    const name = (day) => day === today ? 'Today' : day === yesterday ? 'Yesterday' : weekday(day)
    const rows = days.slice(0, 4)
    const most = Math.max(...rows.map((d) => d.n))

    // the big number
    let big
    if (history) {
        const from = dayOf(new Date(`${today}T12:00:00Z`).getTime() - (reach[range] - 1) * 86400000)
        const total = days.filter((d) => d.day >= from).reduce((t, d) => ({ n: t.n + d.n, ms: t.ms + d.ms }), { n: 0, ms: 0 })
        const short = dayOf(history.since) > from
        big = { ...total, when: short ? `since ${shortDate(history.since)}` : `in the last ${ranges.find((r) => r.key === range)?.short}` }
    } else {
        const first = days[0].day === today ? days[0] : { n: 0, ms: 0 }
        big = { ...first, when: 'today', more: first.more }
    }
    return (
        <>
            <p className='flex items-baseline gap-2'>
                <span className='text-[clamp(1.9rem,1.4rem+1.1vw,2.6rem)] leading-none font-semibold tracking-[-0.035em] tabular-nums'>{big.n.toLocaleString('en-GB')}{big.more && '+'}</span>
                <span className='text-[12px] leading-[1.4] text-muted'>{big.n === 1 ? 'song' : 'songs'} {big.when}{big.ms > 0 && <>, {spent(big.ms)}</>}</span>
            </p>
            <ul className='mt-3 grid gap-1.5 border-t border-step pt-3 text-[12px] leading-[1.4]'>
                {rows.map((d) => (
                    <li key={d.day} className='grid grid-cols-[4.6rem_minmax(0,1fr)_auto] items-center gap-x-2.5'>
                        <span className='truncate text-muted'>{name(d.day)}</span>
                        <span className='h-1.5 overflow-hidden rounded-full bg-step'>
                            <span className='block h-full rounded-full bg-blue-600' style={{ width: `${(d.n / most) * 100}%` }}/>
                        </span>
                        <span className='tabular-nums'>{d.more && 'at least '}{d.n} · {spent(d.ms)}</span>
                    </li>
                ))}
            </ul>
        </>
    )
}

// Three cards at the foot of Most played: when in the day I listen, how much I've played lately, and how long I've
// listened each day over the last six months.
const Insights = ({ recent, now, history, range, ranges }) => {
    // when, from the last plays
    const plays = recent.map((song) => {
        const { h, m } = clockOf(song.played)
        return { at: h + m / 60, time: `${h % 12 || 12}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`, name: song.name }
    })
    // or, once more are kept than Spotify's last plays, every play kept, by hour
    const kept = history?.hours?.reduce((sum, n) => sum + n, 0) ?? 0
    const hourly = kept > plays.length ? history.hours : null
    const parts = {}
    if (hourly) hourly.forEach((n, h) => { parts[partOf(h)] = (parts[partOf(h)] ?? 0) + n })
    else for (const play of plays) parts[partOf(Math.floor(play.at))] = (parts[partOf(Math.floor(play.at))] ?? 0) + 1
    const mostly = Object.entries(parts).sort((a, b) => b[1] - a[1])[0]?.[0]
    const from = hourly ? `from all ${kept.toLocaleString('en-GB')} plays since ${shortDate(history.since)}` : `from my last ${recent.length} plays`

    // every day's songs and time, for the calendar; counting begins with the oldest of Spotify's plays, or keeping
    const days = Object.fromEntries(daysOf(recent, history).map(({ day, n, ms }) => [day, { n, ms }]))
    const today = recent.length > 0 ? dayOf(now ?? recent[0].played) : null
    const counted = history ? dayOf(history.since) : recent.length > 0 ? dayOf(recent.at(-1).played) : null
    return (
        // laid out by the width of the column it's in: two across, then three (with hairlines between) once there's room,
        // which is from about an 1180px window, so the liked songs don't drop out of the dashboard on a laptop screen;
        // the clock's chart is narrow, so its column is too, and the other two get the room.
        // Each hairline is on a card's right edge (divide-x), so the room goes on that side too, the gap on the other.
        <div className='@container'>
        <div className='grid gap-x-[clamp(16px,1.6vw,28px)] gap-y-8 @min-[30rem]:grid-cols-2 @min-[40rem]:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)] @min-[40rem]:divide-x @min-[40rem]:divide-step @min-[40rem]:[&>*:not(:last-child)]:pr-[clamp(16px,1.6vw,28px)]'>
            {recent.length > 0 && (
                <Card title='Around the clock' note={mostly && `Mostly ${mostly}, ${from}`}>
                    <SunArc plays={plays} hourly={hourly} now={now == null ? null : clockOf(now).h + clockOf(now).m / 60}/>
                </Card>
            )}

            {recent.length > 0 && (
                <Card title='Songs played' note={history ? `Every play counted since ${shortDate(history.since)}` : `From my last ${recent.length} plays`}>
                    <Played recent={recent} now={now} history={history} range={range} ranges={ranges}/>
                </Card>
            )}

            {recent.length > 0 && (
                <Card title='Every day' note={`Time listened each day, the last 6 months${history ? '' : ' (from my last plays)'}`}>
                    <DayGrid days={days} today={today} since={counted}/>
                </Card>
            )}
        </div>
        </div>
    )
}

const count = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`

// A playlist in a dialog over the page: its cover, name and description, then its songs.
const PlaylistDetails = ({ playlist, onClose }) => (
    <Dialog open={!!playlist} onClose={onClose} labelledBy='playlist-title' className='w-[min(960px,calc(100vw-32px))]'>
        {playlist && (
            <div className='grid gap-y-8 p-6 sm:p-10'>
                <div className='grid items-end gap-x-8 gap-y-5 sm:grid-cols-[11rem_minmax(0,1fr)]'>
                    <div className='w-32 sm:w-full'>
                        <Cover src={playlist.image} sizes='(min-width: 640px) 176px, 128px' lift={false} className='shadow-object'/>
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

                {/* play it here, without leaving the page */}
                <Embed kind='playlist' id={playlist.id} title={`Play ${playlist.name}`}/>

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
// at its top; under them three cards of figures (Insights). The second, Discover, is my playlists drifting
// across the screen (Discover.jsx). Breakpoints are written
// in px (min-[640px] rather than sm) so they sort correctly against min-[900px].
// The albums for the wheel: the ones I've played most, from the plays kept, then any more from my top songs and
// recent plays, so there are enough to go round from the start, up to `wheel`. Each needs a cover.
const wheel = 30
const wheelOf = (kept, top, recent) => {
    const albums = new Map((kept ?? []).map((album) => [album.id, album]))
    const songs = [...(top.tracks.short_term ?? []), ...(top.tracks.medium_term ?? []), ...(top.tracks.long_term ?? []), ...recent]
    for (const song of songs) {
        if (albums.size >= wheel) break
        if (!song.albumId || !song.image || albums.has(song.albumId)) continue
        albums.set(song.albumId, { id: song.albumId, name: song.album, artist: song.albumArtists?.[0] ?? song.artists[0]?.name ?? null, image: song.image, link: song.albumLink, n: 0, ms: 0 })
    }
    return [...albums.values()].slice(0, wheel)
}

const Listening = ({ head, hero, recent, updated, top, ranges, liked, history, playlists, profile, albums: kept }) => {
    const clock = useNow()
    const [range, setRange] = useState(ranges[0].key)
    const fit = useRef(null)
    const shown = useRows(fit)  // as many of my top songs and artists as fit

    // The window holds on the dashboard and moves on to Discover only on a determined scroll (see useSectionLock.js).
    // Next keeps a page you've left hidden in the background; that stops the hook's listeners, so other pages scroll as usual.
    const dashboard = useRef(null)
    const lists = useRef(null)
    const spin = useRef(null)
    const { push, holding } = useSectionLock([dashboard, lists, spin])
    const [open, setOpen] = useState(null)  // the playlist whose songs are showing, or null
    const songs = top.tracks[range] ?? []
    const artists = top.artists[range] ?? []
    // what each has done since the longer range: the last 4 weeks against 6 months, 6 months against the year
    // in the ranges' short names ("4 weeks", "6 months", "1 year")
    const over = ranges.find((r) => r.key === range)?.short
    const than = longer[range] && ranges.find((r) => r.key === longer[range])?.short
    const songWas = places(longer[range] && top.tracks[longer[range]], songKey)
    const artistWas = places(longer[range] && top.artists[longer[range]], (artist) => artist.id)
    const hasTop = Object.values(top.tracks).some((l) => l.length) || Object.values(top.artists).some((l) => l.length)
    const albums = wheelOf(kept, top, recent)
    // what the window moves on to from the part it's holding on, for the hint at the foot of the screen
    const next = holding < 0 ? undefined : ['dashboard', playlists.length > 0 && 'discover', albums.length >= 6 && 'spin'].filter(Boolean)[holding + 1]
    const [hint, setHint] = useState('discover')
    if (next && next !== hint) setHint(next)

    if (recent.length === 0 && !hasTop && playlists.length === 0) {
        return (
            <>
                {head}
                <section aria-label='Listening' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
                    <p className='text-center text-[13px] leading-[1.4] text-muted'>Spotify can’t be reached just now. Try again in a minute.</p>
                </section>
            </>
        )
    }

    return (
        <>
            {/* at least a window tall (useSectionLock sets it), its parts stretching to fill; on wide screens the foot
                leaves room for the "Keep scrolling" hint, so it never sits over the figures */}
            <div ref={dashboard} className='relative isolate flex flex-col pb-6 min-[900px]:pb-16'>
                {/* a soft wash of the playing song's colour behind the top of the page (set by NowPlaying.jsx) */}
                <div aria-hidden='true' className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-[90%] transition-[--tint] duration-[1600ms] ease-out motion-reduce:transition-none'
                style={{ background: 'radial-gradient(55% 50% at 24% 42%, color-mix(in srgb, var(--tint) 36%, transparent), transparent 72%), radial-gradient(40% 40% at 78% 18%, color-mix(in srgb, var(--tint) 16%, transparent), transparent 70%)' }}/>
                {head}
                <section aria-label='Listening' className='flex flex-1 flex-col px-[clamp(16px,5.5vw,88px)]'>
                    <div className='grid flex-1 items-start gap-x-[clamp(24px,3vw,48px)] gap-y-12 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[900px]:items-stretch'>
                        {/* on the left, what I'm listening to now and lately */}
                        <div className='flex min-w-0 flex-col gap-5'>
                            {hero}
                            {recent.length > 0 && <Recent songs={recent} liked={liked.recent ?? []} now={clock} updated={updated}/>}
                        </div>

                        {/* on the right, what I play most, over the range chosen at its top (and the figures, even if
                            what I play most can't be had just now) */}
                        {(hasTop || recent.length > 0) && (
                            <section aria-labelledby={hasTop ? 'listening-most' : undefined} aria-label={hasTop ? undefined : 'Insights'} className='flex min-w-0 flex-col'>
                                {hasTop && <>
                                <Head id='listening-most' title='Most played'>
                                    <Over ranges={ranges} value={range} onChange={setRange}/>
                                </Head>
                                {/* on wide screens the lists take any room to spare (size containment: their rows add no height,
                                    so the column's height comes from the one beside it), showing as many rows as fit */}
                                <div ref={fit} className='mt-3 grid gap-x-[clamp(16px,2.4vw,32px)] gap-y-8 min-[640px]:grid-cols-2 min-[900px]:min-h-[15.5rem] min-[900px]:flex-1 min-[900px]:overflow-hidden min-[900px]:[contain:size]'>
                                    <TopSongs songs={songs} range={range} shown={shown} was={songWas} over={over} than={than}/>
                                    <Artists artists={artists} range={range} shown={shown} was={artistWas} over={over} than={than}/>
                                </div>
                                <div className='mt-4'><Albums songs={songs} range={range}/></div>
                                </>}
                                {/* the figures at the foot of the column, under a hairline */}
                                <div className={hasTop ? 'mt-[clamp(12px,1vw,18px)] border-t border-step pt-[clamp(14px,1.4vw,22px)]' : 'min-[900px]:mt-auto'}>
                                    <Insights recent={recent} now={clock} history={history} range={range} ranges={ranges}/>
                                </div>
                            </section>
                        )}
                    </div>
                </section>
            </div>

            {playlists.length > 0 && (
                <section ref={lists} aria-labelledby='listening-discover' className='flex flex-col pt-6 pb-10'>
                    <div className='px-[clamp(16px,5.5vw,88px)]'>
                        <Head id='listening-discover' title='Discover' n={playlists.length}>
                            <p className='text-[12px] leading-[1.4] text-muted'>
                                My playlists. <span className='min-[900px]:hidden'>Swipe them along, tap one to open it</span>
                                <span className='hidden min-[900px]:inline'>Drag them along, hover one for more</span>
                            </p>
                        </Head>
                    </div>
                    {/* the rows sit in the middle of the window, edge to edge */}
                    <div className='flex flex-1 flex-col justify-center py-[clamp(28px,5vh,64px)]'>
                        <Discover playlists={playlists} onOpen={setOpen}/>
                    </div>
                    {profile && (
                        <p className='px-[clamp(16px,5.5vw,88px)] text-[13px] leading-[1.4]'>
                            <a href={profile} target='_blank' rel='noreferrer' className={quiet}>From my Spotify ↗</a>
                        </p>
                    )}
                </section>
            )}

            {/* the albums I've played, on a wheel to spin (AlbumWheel.jsx) */}
            {albums.length >= 6 && (
                <section ref={spin} aria-labelledby='listening-spin' className='flex flex-col pt-6 pb-10'>
                    <div className='px-[clamp(16px,5.5vw,88px)]'>
                        <Head id='listening-spin' title='Spin an album'
                        n={albums.length > phone ? <><span className='sm:hidden'>{phone}</span><span className='max-sm:hidden'>{albums.length}</span></> : albums.length}>
                            <p className='text-[12px] leading-[1.4] text-muted'>
                                Ones I’ve played most. <span className='min-[900px]:hidden'>Swipe the wheel or tap Spin</span>
                                <span className='hidden min-[900px]:inline'>Drag the wheel or press Spin, and see what comes up</span>
                            </p>
                        </Head>
                    </div>
                    {/* the wheel in the middle of the window */}
                    <div className='flex flex-1 flex-col justify-center py-[clamp(16px,4vh,48px)]'>
                        <AlbumWheel albums={albums}/>
                    </div>
                </section>
            )}

            {/* while the window holds on a part with another after it, a hint at the foot of the screen, filling as you
                push on; it keeps its words while it fades out */}
            {(playlists.length > 0 || albums.length >= 6) && (
                <div aria-hidden='true' className={`pointer-events-none fixed inset-x-0 bottom-5 z-40 hidden justify-center transition-opacity duration-300 min-[900px]:flex
                ${next ? 'opacity-100' : 'opacity-0'}`}>
                    <span className='relative overflow-hidden rounded-full bg-white/90 px-3.5 py-1.5 text-[12px] leading-[1.4] text-muted shadow-float backdrop-blur-sm'>
                        <span className='absolute inset-y-0 left-0 bg-blue-600/12 transition-[width] duration-150 ease-out' style={{ width: `${push * 100}%` }}/>
                        <span className='relative'>{(next ?? hint) === 'spin' ? 'Keep scrolling to spin an album ↓' : 'Keep scrolling to discover ↓'}</span>
                    </span>
                </div>
            )}

            <PlaylistDetails playlist={open} onClose={() => setOpen(null)}/>
        </>
    )
}

export default Listening
