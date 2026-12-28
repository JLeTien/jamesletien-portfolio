import Image from 'next/image'
import Stars from './Stars'
import { lift } from './lift'
import { day } from '../data/dates'

// The top of the Films page: my three highest-rated films standing on a podium, and a few figures from my diary,
// like how long I've spent watching, printed on a cinema receipt. Both come from the diary entries Letterboxd's
// feed holds (see getFilms.js), so they cover the films I've watched lately rather than every film I've ever
// logged; the receipt says from when.

// 1300 minutes as "21h 40m".
const length = (minutes) => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ')

// The same film watched twice is one film: it keeps its best rating (and its latest watch, when two are rated the same).
const distinct = (films) => {
    const best = new Map()
    for (const film of films) {
        const key = film.tmdb ?? film.title
        const kept = best.get(key)
        if (!kept || (film.rating ?? -1) > (kept.rating ?? -1)) best.set(key, film)
    }
    return [...best.values()]
}

// Highest rated first; among films rated the same, ones I liked, then the latest watched.
const topRated = (films) => distinct(films)
    .filter((film) => film.rating != null)
    .sort((a, b) => b.rating - a.rating || b.liked - a.liked || (b.watched ?? '').localeCompare(a.watched ?? ''))
    .slice(0, 3)

// The receipt's lines, each a label and a value; a line is left off when there's nothing to put on it.
const lines = (films) => {
    const timed = films.filter((film) => film.details?.runtime)
    const minutes = timed.reduce((sum, film) => sum + film.details.runtime, 0)
    const rated = films.filter((film) => film.rating != null)
    const rewatches = films.filter((film) => film.rewatch).length
    const longest = timed.reduce((most, film) => (film.details.runtime > (most?.details.runtime ?? 0) ? film : most), null)

    // the genre most of the films share
    const genres = new Map()
    for (const film of distinct(films)) for (const genre of film.details?.genres ?? []) genres.set(genre, (genres.get(genre) ?? 0) + 1)
    const [genre] = [...genres].sort((a, b) => b[1] - a[1])[0] ?? []

    // the most films I watched in one day
    const days = new Map()
    for (const film of films) if (film.watched) days.set(film.watched, (days.get(film.watched) ?? 0) + 1)
    const most = Math.max(0, ...days.values())

    return [
        minutes > 0 && ['Time watching', length(minutes)],
        ['Films', films.length],
        rewatches > 0 && ['Rewatches', rewatches],
        rated.length > 0 && ['Average', <>{(rated.reduce((sum, film) => sum + film.rating, 0) / rated.length).toFixed(1)}<span aria-label=' stars'> ★</span></>],
        genre && ['Mostly', genre],
        longest && ['Longest sit', length(longest.details.runtime)],
        most > 1 && ['Most in a day', most],
    ].filter(Boolean)
}

// How tall each place's step is, and where it stands: second on the left, first in the middle, third on the right.
const step = ['h-16', 'h-11', 'h-7']
const stand = ['order-2', 'order-1', 'order-3']

const rule = <p aria-hidden='true' className='my-3 overflow-hidden whitespace-nowrap text-muted'>{'- '.repeat(40)}</p>

const FilmHighlights = ({ films }) => {
    if (films.length === 0) return null
    const top = topRated(films)
    const since = films.map((film) => film.watched).filter(Boolean).sort()[0]
    return (
        <section aria-label='Highlights'
        className='grid items-end gap-x-[clamp(32px,5vw,96px)] gap-y-14 px-[clamp(16px,5.5vw,88px)] pb-20 min-[900px]:grid-cols-[minmax(0,3fr)_minmax(280px,2fr)]'>
            {top.length > 0 && (
                <div>
                    <h2 id='films-top' className='mb-6 text-[13px] leading-[1.4] font-medium'>James’ top {top.length}</h2>
                    {/* In the page's order the films go first to third; only the podium puts first in the middle. Each
                        film is two rows of the list's grid, so the steps all stand on one line whatever the titles' length. */}
                    <ol aria-labelledby='films-top' className='grid max-w-[620px] grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)] grid-rows-[auto_auto] gap-x-[clamp(8px,1.4vw,20px)]'>
                        {top.map((film, i) => (
                            <li key={film.id} className={`row-span-2 grid grid-rows-subgrid ${stand[i]}`}>
                                <a href={film.link} target='_blank' rel='noreferrer' className='group key-name row-span-2 grid grid-rows-subgrid'>
                                    <span className='self-end'>
                                        <span className={`block overflow-hidden rounded-[4px] bg-step shadow-[0_10px_30px_-14px_rgb(0_0_0/0.4)] ${lift}`}>
                                            {film.poster
                                                ? <Image src={film.poster} alt='' width={400} height={600} sizes='(min-width: 900px) 16vw, 32vw' loading='eager' className='aspect-[2/3] h-auto w-full object-cover'/>
                                                : <span className='block aspect-[2/3]'/>}
                                        </span>
                                        <span className={`mt-3 flex items-end justify-center rounded-t-[4px] bg-step ${step[i]}`}>
                                            <span className='pb-1 text-[clamp(1.2rem,1rem+1vw,1.9rem)] leading-none font-semibold tracking-[-0.04em] text-muted tabular-nums'>
                                                <span className='sr-only'>No. </span>{i + 1}
                                            </span>
                                        </span>
                                    </span>
                                    <span className='self-start pt-2 text-center'>
                                        <span className='line-clamp-3 text-[12px] leading-[1.35] underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600 min-[900px]:line-clamp-2 min-[900px]:text-[13px]'>
                                            <span data-key>{film.title}</span>
                                        </span>
                                        <span className='mt-1 flex items-center justify-center gap-1.5 text-[11px]'>
                                            <Stars rating={film.rating}/>
                                            {film.liked && <span role='img' aria-label='Liked' className='text-orange-600'>♥</span>}
                                        </span>
                                    </span>
                                </a>
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            {/* The numbers, as a receipt from the cinema: white paper, a torn bottom edge, set a little crooked. */}
            <div className='mx-auto w-full max-w-[340px] -rotate-1 bg-white px-6 pt-6 pb-8 font-mono text-[12px] leading-[1.9] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_30px_-16px_rgb(0_0_0/0.25)] [mask:radial-gradient(circle_at_50%_100%,transparent_5px,#000_5.5px)_bottom/14px_100%_repeat-x]'>
                <h2 className='text-center text-[13px] font-semibold tracking-[0.2em] uppercase'>Le Tien Cinema</h2>
                {since && <p className='text-center text-muted'>{day(since)} – today</p>}
                {rule}
                <dl>
                    {lines(films).map(([label, value]) => (
                        <div key={label} className='flex gap-2'>
                            <dt className='flex min-w-0 flex-1 gap-2'>
                                <span className='shrink-0'>{label}</span>
                                <span aria-hidden='true' className='min-w-0 flex-1 overflow-hidden whitespace-nowrap text-muted/50'>{'.'.repeat(60)}</span>
                            </dt>
                            <dd className='shrink-0 tabular-nums'>{value}</dd>
                        </div>
                    ))}
                </dl>
                {rule}
                <p className='text-center text-muted'>From my last {films.length} diary {films.length === 1 ? 'entry' : 'entries'}</p>
            </div>
        </section>
    )
}

export default FilmHighlights
