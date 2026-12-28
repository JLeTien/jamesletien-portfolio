import Image from 'next/image'
import Stars from './Stars'
import { day } from '../data/dates'

// The top of the Films page: my three highest-rated films, and a few figures from my diary, like how long I've
// spent watching. Both come from the diary entries Letterboxd's feed holds (see getFilms.js), so they cover the
// films I've watched lately rather than every film I've ever logged; the note under "In numbers" says from when.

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

const figures = (films) => {
    const timed = films.filter((film) => film.details?.runtime)
    const minutes = timed.reduce((sum, film) => sum + film.details.runtime, 0)
    const rated = films.filter((film) => film.rating != null)
    const rewatches = films.filter((film) => film.rewatch).length
    const longest = timed.reduce((most, film) => (film.details.runtime > (most?.details.runtime ?? 0) ? film : most), null)

    // the genre most of the films share
    const genres = new Map()
    for (const film of distinct(films)) for (const genre of film.details?.genres ?? []) genres.set(genre, (genres.get(genre) ?? 0) + 1)
    const [genre, inFilms] = [...genres].sort((a, b) => b[1] - a[1])[0] ?? []

    // the day I watched the most
    const days = new Map()
    for (const film of films) if (film.watched) days.set(film.watched, (days.get(film.watched) ?? 0) + 1)
    const [busiest, onBusiest] = [...days].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0] ?? []

    return [
        minutes > 0 && { big: length(minutes), label: minutes >= 24 * 60 ? `sat watching films, over ${Math.floor(minutes / 60 / 24)} ${Math.floor(minutes / 60 / 24) === 1 ? 'day' : 'days'} straight` : 'sat watching films' },
        { big: films.length, label: `${films.length === 1 ? 'film' : 'films'} watched${rewatches ? `, ${rewatches} of them ${rewatches === 1 ? 'a rewatch' : 'rewatches'}` : ''}` },
        rated.length > 0 && { big: (rated.reduce((sum, film) => sum + film.rating, 0) / rated.length).toFixed(1), star: true, label: 'my average rating' },
        genre && { big: genre, label: `my most watched genre, in ${inFilms} of ${distinct(films).length} films` },
        longest && { big: length(longest.details.runtime), label: `my longest sit, for ${longest.title}` },
        onBusiest > 1 && { big: onBusiest, label: `films in one day, on ${day(busiest)}` },
    ].filter(Boolean)
}

const Heading = ({ id, title, note }) => (
    <div className='mb-6 text-[13px] leading-[1.4]'>
        <h2 id={id} className='font-medium'>{title}</h2>
        {note && <p className='mt-0.5 text-muted'>{note}</p>}
    </div>
)

const FilmHighlights = ({ films }) => {
    if (films.length === 0) return null
    const top = topRated(films)
    const since = films.map((film) => film.watched).filter(Boolean).sort()[0]
    return (
        <section aria-label='Highlights'
        className='grid items-start gap-x-[clamp(32px,5vw,96px)] gap-y-14 px-[clamp(16px,5.5vw,88px)] pb-20 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]'>
            {top.length > 0 && (
                <div>
                    <Heading id='films-top' title={`My top ${top.length}`} note='My highest-rated films lately'/>
                    <ol aria-labelledby='films-top' className='grid grid-cols-3 gap-[clamp(10px,1.4vw,22px)]'>
                        {top.map((film, i) => (
                            <li key={film.id}>
                                <a href={film.link} target='_blank' rel='noreferrer' className='group key-name block'>
                                    <span className='block overflow-hidden rounded-sm bg-step transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 motion-reduce:transition-none'>
                                        {film.poster
                                            ? <Image src={film.poster} alt='' width={600} height={900} sizes='(min-width: 900px) 15vw, 30vw' loading='eager' className='aspect-[2/3] h-auto w-full object-cover'/>
                                            : <span className='block aspect-[2/3]'/>}
                                    </span>
                                    <span className='mt-3 block text-[11px] leading-[1.4] text-muted tabular-nums'>No. {i + 1}{film.year && <> · {film.year}</>}</span>
                                    <span className='mt-0.5 line-clamp-2 text-[13px] leading-[1.35] underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600'><span data-key>{film.title}</span></span>
                                    <span className='mt-1 flex items-center gap-2 text-[12px] leading-[1.4]'>
                                        <Stars rating={film.rating}/>
                                        {film.liked && <span role='img' aria-label='Liked' className='text-orange-600'>♥</span>}
                                    </span>
                                </a>
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            <div>
                <Heading title='In numbers' note={`From my last ${films.length} diary entries${since ? `, since ${day(since)}` : ''}`}/>
                <dl className='grid grid-cols-2 gap-x-[clamp(16px,2vw,32px)] gap-y-7 border-t border-step pt-6'>
                    {figures(films).map(({ big, star, label }) => (
                        <div key={label} className='flex min-w-0 flex-col-reverse justify-end'>
                            <dt className='mt-1.5 text-[12px] leading-[1.4] text-muted'>{label}</dt>
                            <dd className='flex items-baseline gap-1.5 truncate text-[clamp(1.6rem,1.2rem+1vw,2.3rem)] leading-none font-semibold tracking-[-0.035em] tabular-nums'>
                                {big}
                                {star && <span aria-hidden='true' className='text-[0.6em]'>★</span>}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    )
}

export default FilmHighlights
