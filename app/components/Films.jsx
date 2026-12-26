'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { LayoutGrid, List, ChevronDown, RotateCw } from 'lucide-react'
import Dialog from './Dialog'
import { useReveal, reveal } from './useReveal'
import Stars from './Stars'
import { day } from '../data/dates'

// Letterboxd posters are 2:3.
const poster = { width: 600, height: 900 }

// "Name", "Name and Name" or "Name, Name and Name".
const list = (names) => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]

// 137 minutes as "2h 17m".
const runtime = (minutes) => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ')

// A rewatch is marked with a circling arrow (from Lucide), as on Letterboxd.
const Rewatched = () => (
    <span role='img' aria-label='Rewatch' title='Rewatch' className='inline-flex self-center'>
        <RotateCw size={13} strokeWidth={2} aria-hidden='true'/>
    </span>
)

// Rating, like and rewatch, then the day it was watched.
const Details = ({ rating, liked, rewatch, watched }) => (
    <p className='flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[13px] leading-[1.4] text-muted'>
        {rating != null && <Stars rating={rating} className='text-ink'/>}
        {liked && <span role='img' aria-label='Liked' className='text-orange-600'>♥</span>}
        {rewatch && <Rewatched/>}
        {watched && <time dateTime={watched}>{day(watched)}</time>}
    </p>
)

// The review's paragraphs, or with `short` its first four lines; one that may give the plot away stays folded until asked for.
const Review = ({ review, spoilers, short = false }) => {
    if (!review.length) return null
    const text = short
        ? <p className='line-clamp-4'>{review.join(' ')}</p>
        : <div className='grid max-w-[62ch] gap-3 text-[15px] leading-[1.6] whitespace-pre-line'>{review.map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
    return spoilers
        ? <details className='group'>
            <summary className='cursor-pointer list-none text-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden'>
                May contain spoilers. <span className='underline decoration-blue-600 decoration-2 underline-offset-4 group-open:hidden'>Show review</span>
            </summary>
            <div className='mt-3'>{text}</div>
        </details>
        : text
}

// A film's poster, which lifts a little when the button it sits in is hovered.
const Poster = ({ src, sizes, className = '' }) => (
    <span className={`block overflow-hidden rounded-sm bg-step transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 motion-reduce:transition-none ${className}`}>
        {src
            ? <Image src={src} alt='' {...poster} sizes={sizes} className='aspect-[2/3] h-auto w-full object-cover'/>
            : <span className='block aspect-[2/3]'/>}
    </span>
)

// The two layouts' icons are from Lucide (lucide.dev), like the Reading page's: a grid of posters, and a list.
const icon = { size: 20, strokeWidth: 1.75, 'aria-hidden': true }
const views = [
    { key: 'grid', label: 'Grid', Icon: () => <LayoutGrid {...icon}/> },
    { key: 'list', label: 'List', Icon: () => <List {...icon}/> },
]

// How each list can be sorted; the first is how it starts.
const byTitle = (a, b) => a.title.localeCompare(b.title)
const byWatch = (a, b) => (b.watched ?? '').localeCompare(a.watched ?? '') || b.logged - a.logged
const byRelease = (a, b) => (b.year ?? '').localeCompare(a.year ?? '') || byTitle(a, b)
const sorts = {
    watched: [
        { key: 'watched', label: 'Date watched', compare: byWatch },
        { key: 'rating', label: 'My rating', compare: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byWatch(a, b) },
        { key: 'released', label: 'Release year', compare: byRelease },
        { key: 'title', label: 'Title', compare: byTitle },
    ],
    watchlist: [
        { key: 'added', label: 'Date added', compare: (a, b) => a.added - b.added },
        { key: 'released', label: 'Release year', compare: byRelease },
        { key: 'title', label: 'Title', compare: byTitle },
    ],
}

// On phones, the latest watch, large, with who directed it and my whole review, as the page used to open.
// The poster, or "About the film", opens the film's details.
const Latest = ({ film, onOpen }) => (
    <article aria-labelledby='film-latest' className='mb-12 grid items-start gap-y-6 sm:hidden'>
        <button type='button' onClick={() => onOpen(film)} aria-haspopup='dialog' aria-label={`About ${film.title}`}
        className='group block w-[min(15rem,60vw)] cursor-pointer'>
            <Poster src={film.poster} sizes='60vw'/>
        </button>
        <div className='grid gap-4'>
            <p className='text-[13px] leading-[1.4] text-muted'>Latest watch</p>
            <div className='grid gap-1.5'>
                <h2 id='film-latest' className='text-[1.5rem] leading-[1.1] font-medium tracking-[-0.03em]'>
                    {film.title} <span className='font-normal text-muted'>{film.year}</span>
                </h2>
                {film.details?.directors.length > 0 && <p className='text-[15px] leading-[1.4] text-muted'>Directed by {list(film.details.directors)}</p>}
            </div>
            <Details {...film}/>
            <Review review={film.review} spoilers={film.spoilers}/>
            <p className='flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-[1.4]'>
                <button type='button' onClick={() => onOpen(film)} aria-haspopup='dialog'
                className='cursor-pointer underline decoration-step decoration-1 underline-offset-[3px] transition-[text-decoration-color] hover:decoration-blue-600'>
                    About the film
                </button>
                <a href={film.link} target='_blank' rel='noreferrer' className='text-muted transition-colors hover:text-ink'>View on Letterboxd ↗</a>
            </p>
        </div>
    </article>
)

// Posters, each opening the film's details. The films I've watched are larger: on phones two to a row, left-aligned,
// with my rating, the day and the start of my review, as before; on wider screens four to a row, then six, filling the width
// as the page first had them. The watchlist is smaller, more to a row. With `featured`, the first film is left out on phones, where Latest shows it.
const sizes = {
    large: {
        list: 'gap-x-[10px] gap-y-10 sm:gap-x-[var(--gap)] sm:[--gap:clamp(10px,1.4vw,22px)]',
        item: 'w-[calc((100%-10px)/2)] sm:w-[calc((100%-3*var(--gap))/4)] lg:w-[calc((100%-5*var(--gap))/6)]',
        image: '(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 50vw',
    },
    small: {
        list: 'justify-center gap-x-3 gap-y-9 sm:gap-x-[var(--gap)] sm:[--gap:clamp(10px,1.2vw,20px)]',
        item: 'w-[calc((100%-24px)/3)] sm:w-[calc((100%-4*var(--gap))/5)] lg:w-[calc((100%-7*var(--gap))/8)]',
        image: '(min-width: 1024px) 12vw, (min-width: 640px) 20vw, 30vw',
    },
}

const Grid = ({ films, size, featured = false, onOpen }) => {
    const ref = useReveal()
    const { list, item, image } = sizes[size]
    const large = size === 'large'
    return (
        <ul ref={ref} className={`flex flex-wrap items-start ${list}`}>
            {films.map((film, i) => (
                <li key={film.id} className={`${item} ${featured && i === 0 ? 'hidden sm:block' : ''} ${reveal}`}>
                    <button type='button' onClick={() => onOpen(film)} aria-haspopup='dialog'
                    className={`group block w-full cursor-pointer ${large ? 'text-left sm:text-center' : 'text-center'}`}>
                        <Poster src={film.poster} sizes={image}/>
                        {large && <span className='block pt-3.5 text-[13px] leading-[1.4] sm:hidden'>{film.title} <span className='text-muted'>{film.year}</span></span>}
                        <span className={`mt-3 line-clamp-2 text-[13px] leading-[1.35] ${large ? 'max-sm:hidden' : ''}`}>{film.title}</span>
                        <span className={`mt-1 flex-wrap items-center justify-center gap-x-2 text-[12px] leading-[1.4] text-muted ${large ? 'hidden sm:flex' : 'flex'}`}>
                            {film.year}
                            {film.rating != null && <Stars rating={film.rating} className='text-ink'/>}
                            {film.rewatch && <Rewatched/>}
                        </span>
                    </button>
                    {large && (
                        <div className='grid gap-1.5 pt-1.5 text-[13px] leading-[1.4] sm:hidden'>
                            <Details {...film}/>
                            <Review review={film.review} spoilers={film.spoilers} short/>
                        </div>
                    )}
                </li>
            ))}
        </ul>
    )
}

// What each list's rows show beyond the poster and title: for films I've watched, when it came out, how I rated it,
// when I watched it and whether it was a rewatch; for the watchlist, when it came out, who directed it and how long it runs.
const columns = {
    watched: [
        { label: 'Released', cell: (film) => film.year },
        { label: 'Rating', cell: (film) => (
            <span className='inline-flex items-center gap-1.5'>
                {film.rating != null ? <Stars rating={film.rating} className='text-ink'/> : <span className='text-muted'>Not rated</span>}
                {film.liked && <span role='img' aria-label='Liked' className='text-orange-600'>♥</span>}
            </span>
        ) },
        { label: 'Watched', cell: (film) => film.watched && <time dateTime={film.watched}>{day(film.watched)}</time> },
        { label: 'Rewatch', cell: (film) => film.rewatch ? <Rewatched/> : <span className='sr-only'>First watch</span> },
    ],
    watchlist: [
        { label: 'Released', cell: (film) => film.year },
        { label: 'Directed by', cell: (film) => film.details?.directors.length > 0 && list(film.details.directors) },
        { label: 'Runtime', cell: (film) => film.details?.runtime && runtime(film.details.runtime) },
        { label: 'Genre', cell: (film) => film.details?.genres.slice(0, 2).join(', ') },
    ],
}
const rowGrid = 'grid grid-cols-[44px_minmax(0,1fr)] items-center gap-x-4 sm:grid-cols-[44px_minmax(0,1fr)_5rem_8rem_7.5rem_7rem]'

// One film to a row, its details in columns (under the title on phones); each row opens the film's details.
const Rows = ({ films, which, onOpen }) => {
    const ref = useReveal()
    const cells = columns[which]
    return (
        <div className='text-[13px] leading-[1.4]'>
            <p aria-hidden='true' className={`${rowGrid} hidden border-b border-step pb-2.5 text-muted sm:grid`}>
                <span/>
                <span>Film</span>
                {cells.map(({ label }) => <span key={label}>{label}</span>)}
            </p>
            <ul ref={ref}>
                {films.map((film) => (
                    <li key={film.id} className={`border-b border-step ${reveal}`}>
                        <button type='button' onClick={() => onOpen(film)} aria-haspopup='dialog'
                        className={`${rowGrid} group w-full cursor-pointer py-2.5 text-left transition-colors hover:bg-step/50`}>
                            <Poster src={film.poster} sizes='44px'/>
                            <span className='min-w-0'>
                                <span className='block truncate underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600'>{film.title}</span>
                                {/* on phones the columns fold into one line under the title */}
                                <span className='mt-0.5 flex flex-wrap items-center gap-x-2.5 text-muted sm:hidden'>
                                    {cells.map(({ label, cell }) => <span key={label}>{cell(film)}</span>)}
                                </span>
                            </span>
                            {cells.map(({ label, cell }) => (
                                <span key={label} className='hidden min-w-0 truncate sm:block'>{cell(film) || <span className='text-muted'>–</span>}</span>
                            ))}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    )
}

const Fact = ({ label, children }) => children ? (
    <>
        <dt className='text-muted'>{label}</dt>
        <dd>{children}</dd>
    </>
) : null

const Part = ({ title, children }) => (
    <section className='border-t border-step pt-6 min-[720px]:col-span-2'>
        <h3 className='text-[13px] leading-[1.4] font-medium'>{title}</h3>
        <div className='mt-4'>{children}</div>
    </section>
)

// A film's details in a dialog over the page: a still across the top, what it's about and who made it, the leading cast
// (who played whom), my review (or, for one on my watchlist, just that it is), then more stills.
// `film` is the open film, or null when it's closed.
// Without TMDB's details (see getFilmDetails.js) it shows just what Letterboxd gives.
const FilmDetails = ({ film, onClose }) => {
    const details = film?.details
    return (
        <Dialog open={!!film} onClose={onClose} labelledBy='film-details-title' className='w-[min(960px,calc(100vw-32px))]'>
            {film && (
                <>
                    {details?.still && (
                        <div className='relative aspect-video max-h-[min(50vh,440px)] w-full bg-step'>
                            <Image src={details.still} alt='' fill sizes='(min-width: 992px) 960px, 100vw' className='object-cover'/>
                            <span className='absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-white to-transparent'/>
                        </div>
                    )}

                    <div className='grid gap-x-10 gap-y-8 p-6 sm:p-10 min-[720px]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]'>
                        {/* over a still, the poster rises into it */}
                        <div className={`relative w-28 self-start min-[720px]:w-full ${details?.still ? '-mt-20 min-[720px]:-mt-32' : ''}`}>
                            {film.poster
                                ? <Image src={film.poster} alt='' {...poster} sizes='(min-width: 720px) 176px, 112px' className='h-auto w-full rounded-sm shadow-[0_10px_30px_rgb(0_0_0/0.2)]'/>
                                : <span className='block aspect-[2/3] rounded-sm bg-step'/>}
                        </div>

                        <div className='min-w-0'>
                            {film.watchlist ? <p className='text-[13px] leading-[1.4] text-muted'>On my watchlist</p> : <Details {...film}/>}
                            <h2 id='film-details-title' className='mt-2 pr-10 text-[clamp(1.5rem,1.1rem+1.3vw,2.25rem)] leading-[1.1] font-medium tracking-[-0.025em]'>
                                {film.title} <span className='font-normal text-muted'>{film.year}</span>
                            </h2>
                            {details?.tagline && <p className='mt-2 text-[15px] leading-[1.4] text-muted italic'>{details.tagline}</p>}
                            {details?.overview && <p className='mt-5 max-w-[40rem] text-[15px] leading-[1.6]'>{details.overview}</p>}
                            {details && (
                                <dl className='mt-7 grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[13px] leading-[1.45]'>
                                    <Fact label='Directed by'>{details.directors.length > 0 && list(details.directors)}</Fact>
                                    <Fact label='Written by'>{details.writers.length > 0 && list(details.writers)}</Fact>
                                    <Fact label='Based on a book by'>{details.source.length > 0 && list(details.source)}</Fact>
                                    <Fact label='Released'>{details.released && day(details.released)}</Fact>
                                    <Fact label='Runtime'>{details.runtime && runtime(details.runtime)}</Fact>
                                    <Fact label='Genre'>{details.genres.join(', ')}</Fact>
                                </dl>
                            )}
                        </div>

                        {details?.cast.length > 0 && (
                            <Part title='Starring'>
                                <ul className='grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-6'>
                                    {details.cast.map((person) => (
                                        <li key={person.name}>
                                            <span className='relative block aspect-[2/3] overflow-hidden rounded-sm bg-step'>
                                                {person.photo && <Image src={person.photo} alt='' fill sizes='(min-width: 640px) 140px, 30vw' className='object-cover'/>}
                                            </span>
                                            <p className='mt-2.5 text-[13px] leading-[1.35] font-medium'>{person.name}</p>
                                            {person.character && <p className='mt-0.5 text-[12px] leading-[1.35] text-muted'>as {person.character}</p>}
                                        </li>
                                    ))}
                                </ul>
                            </Part>
                        )}

                        {!film.watchlist && (
                            <Part title='What I thought'>
                                {film.review.length > 0
                                    ? <Review review={film.review} spoilers={film.spoilers}/>
                                    : <p className='text-[15px] leading-[1.6] text-muted'>No review, just logged.</p>}
                            </Part>
                        )}

                        {details?.stills.length > 0 && (
                            <Part title='Stills'>
                                <ul className='grid grid-cols-2 gap-3'>
                                    {details.stills.map((still) => (
                                        <li key={still} className='relative aspect-video overflow-hidden rounded-sm bg-step'>
                                            <Image src={still} alt='' fill sizes='(min-width: 992px) 440px, 45vw' className='object-cover'/>
                                        </li>
                                    ))}
                                </ul>
                            </Part>
                        )}

                        <p className='flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-[1.4] text-muted min-[720px]:col-span-2'>
                            <a href={film.link} target='_blank' rel='noreferrer' className='transition-colors hover:text-ink'>View on Letterboxd ↗</a>
                            {details && <a href={details.link} target='_blank' rel='noreferrer' className='transition-colors hover:text-ink'>More on TMDB ↗</a>}
                        </p>
                    </div>
                </>
            )}
        </Dialog>
    )
}

// How a list is sorted, as a small menu.
const SortBy = ({ which, value, onChange, className = '' }) => (
    <label className={`flex items-center gap-2 text-[13px] leading-[1.4] text-muted ${className}`}>
        Sort by
        <span className='relative'>
            <select value={value} onChange={(event) => onChange(event.target.value)}
            className='cursor-pointer appearance-none rounded-sm bg-transparent py-1 pr-6 text-ink outline-none focus-visible:ring-2 focus-visible:ring-blue-600'>
                {sorts[which].map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
            </select>
            <ChevronDown size={14} strokeWidth={1.75} aria-hidden='true' className='pointer-events-none absolute top-1/2 right-0.5 -translate-y-1/2'/>
        </span>
    </label>
)

// The count sits up by the label's top, like a footnote number.
const Count = ({ n }) => <sup className='top-0 ml-[0.2em] text-[0.55em] leading-none font-medium tracking-normal text-muted tabular-nums'>{n}</sup>

// Films I've watched, then below them films on my watchlist, each as a grid or a list and sorted as chosen;
// any of them opens its details. The Watched and Watchlist tabs at the top scroll down to their list.
const Films = ({ films, watchlist }) => {
    const [view, setView] = useState('grid')
    const [sortBy, setSortBy] = useState({ watched: 'watched', watchlist: 'added' })  // each list keeps its own
    const [inView, setInView] = useState('watched')  // the list on screen, whose tab is underlined
    const [open, setOpen] = useState(null)  // the film whose details are showing, or null
    const watchlistRef = useRef(null)

    // the watchlist only shows when there's something on it
    const lists = [
        { key: 'watched', label: 'Watched', films },
        { key: 'watchlist', label: 'Watchlist', films: watchlist },
    ].filter((entry) => entry.key === 'watched' || entry.films.length > 0)
    const sorted = (key, entries) => {
        const sort = sorts[key].find((option) => option.key === sortBy[key])
        return { sort, shown: [...entries].sort(sort.compare) }
    }
    const watched = sorted('watched', films)
    const wanted = sorted('watchlist', watchlist)
    // On phones the latest watch leads the page, large, when the films are in the order I watched them.
    const featured = watched.sort.key === 'watched' && watched.shown.length > 1

    // The watchlist counts as on screen once its top is past the middle of the window.
    useEffect(() => {
        const update = () => setInView(watchlistRef.current && watchlistRef.current.getBoundingClientRect().top < window.innerHeight / 2 ? 'watchlist' : 'watched')
        update()
        window.addEventListener('scroll', update, { passive: true })
        window.addEventListener('resize', update)
        return () => {
            window.removeEventListener('scroll', update)
            window.removeEventListener('resize', update)
        }
    }, [])

    const jump = (event, key) => {
        event.preventDefault()
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        document.getElementById(`films-${key}`)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    }

    const show = (key, { sort, shown }) => (
        // keyed by the layout and order, so a change replays the reveal
        <div key={`${view}-${sort.key}`}>
            {shown.length === 0
                ? <p className='text-center text-[13px] leading-[1.4] text-muted'>Nothing logged on Letterboxd yet.</p>
                : view === 'grid'
                    ? <>
                        {key === 'watched' && featured && <Latest film={shown[0]} onOpen={setOpen}/>}
                        <Grid films={shown} size={key === 'watchlist' ? 'small' : 'large'} featured={key === 'watched' && featured} onOpen={setOpen}/>
                    </>
                    : <Rows films={shown} which={key} onOpen={setOpen}/>}
        </div>
    )

    return (
        <section aria-label='Films' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
            <div id='films-watched' className='mb-10 flex scroll-mt-[84px] flex-wrap items-center gap-x-8 gap-y-4 text-[13px] leading-[1.4]'>
                {/* two line icons; a short blue bar, like the tabs' underline, slides under the one showing */}
                <div role='group' aria-label='Layout' className='relative flex gap-1.5'>
                    {views.map(({ key, label, Icon }) => (
                        <button key={key} type='button' aria-pressed={view === key} aria-label={label} title={label} onClick={() => setView(key)}
                        className={`grid size-[34px] place-items-center rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600
                        ${view === key ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                            <Icon/>
                        </button>
                    ))}
                    <span aria-hidden='true'
                    className='absolute -bottom-1 left-[9px] h-0.5 w-4 rounded-full bg-blue-600 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
                    style={{ transform: `translateX(${views.findIndex((v) => v.key === view) * 40}px)` }}/>
                </div>

                <nav aria-label='Films' className='flex flex-wrap gap-x-[clamp(18px,2vw,28px)] gap-y-2 text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]'>
                    {lists.map(({ key, label, films: inList }) => {
                        const active = inView === key
                        return (
                            <a key={key} href={`#films-${key}`} onClick={(event) => jump(event, key)} aria-current={active ? 'location' : undefined}
                            aria-label={`${label}, ${inList.length} ${inList.length === 1 ? 'film' : 'films'}`}
                            className={`flex items-start transition-colors hover:text-ink ${active ? 'text-ink' : 'text-muted'}`}>
                                <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-[5px]' : ''}>{label}</span>
                                <Count n={inList.length}/>
                            </a>
                        )
                    })}
                </nav>

                <SortBy which='watched' value={watched.sort.key} onChange={(key) => setSortBy({ ...sortBy, watched: key })} className='sm:ml-auto'/>
            </div>

            {show('watched', watched)}

            {watchlist.length > 0 && (
                <section ref={watchlistRef} id='films-watchlist' aria-labelledby='films-watchlist-title' className='mt-24 scroll-mt-[84px] border-t border-step pt-10'>
                    <div className='mb-10 flex flex-wrap items-center gap-x-8 gap-y-4'>
                        <h2 id='films-watchlist-title' className='flex items-start text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]'>
                            Watchlist<Count n={watchlist.length}/>
                        </h2>
                        <SortBy which='watchlist' value={wanted.sort.key} onChange={(key) => setSortBy({ ...sortBy, watchlist: key })} className='sm:ml-auto'/>
                    </div>
                    {show('watchlist', wanted)}
                </section>
            )}

            {/* TMDB asks every site using its data to say so */}
            {[...films, ...watchlist].some((film) => film.details) && (
                <p className='mx-auto mt-20 max-w-[60ch] text-center text-[12px] leading-[1.5] text-muted'>
                    Synopses, cast and stills from <a href='https://www.themoviedb.org' target='_blank' rel='noreferrer' className='underline decoration-step underline-offset-[3px] transition-colors hover:text-ink'>TMDB</a>.
                    This product uses the TMDB API but is not endorsed or certified by TMDB.
                </p>
            )}

            <FilmDetails film={open} onClose={() => setOpen(null)}/>
        </section>
    )
}

export default Films
