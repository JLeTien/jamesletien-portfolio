'use client'

import { useState } from 'react'
import Image from 'next/image'
import Dialog from './Dialog'
import { useReveal, reveal } from './useReveal'
import { stars } from '../data/stars'
import { day } from '../data/dates'

// Letterboxd posters are 2:3.
const poster = { width: 600, height: 900 }

// "Name", "Name and Name" or "Name, Name and Name".
const list = (names) => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]

// 137 minutes as "2h 17m".
const runtime = (minutes) => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ')

// Rating, like and rewatch, then the day it was watched.
const Details = ({ rating, liked, rewatch, watched }) => (
    <p className='flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[13px] leading-[1.4] text-muted'>
        {rating != null && <span role='img' aria-label={`Rated ${rating} out of 5`} className='tracking-[0.08em] text-ink'>{stars(rating)}</span>}
        {liked && <span role='img' aria-label='Liked' className='text-orange-600'>♥</span>}
        {rewatch && <span>Rewatch</span>}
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
            ? <Image src={src} alt='' {...poster} sizes={sizes} className='h-auto w-full'/>
            : <span className='block aspect-[2/3]'/>}
    </span>
)

// The latest watch, large, with who directed it and my whole review; on wider screens the poster stays in view beside a long one.
// The poster, or "About the film", opens the film's details.
const Latest = ({ film, onOpen }) => (
    <article aria-labelledby='film-latest' className='grid items-start gap-x-[clamp(20px,3vw,48px)] gap-y-6 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]'>
        <button type='button' onClick={() => onOpen(film)} aria-haspopup='dialog' aria-label={`About ${film.title}`}
        className='group block w-[min(15rem,60vw)] cursor-pointer sm:sticky sm:top-24 sm:w-full'>
            <Poster src={film.poster} sizes='(min-width: 640px) 240px, 60vw'/>
        </button>
        <div className='grid gap-4 sm:pt-1'>
            <p className='text-[13px] leading-[1.4] text-muted'>Latest watch</p>
            <div className='grid gap-1.5'>
                <h2 id='film-latest' className='text-[clamp(1.5rem,1.1rem+1.3vw,2.25rem)] leading-[1.1] font-medium tracking-[-0.03em]'>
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

// Every earlier watch as a poster with its details and the start of its review; the poster or title opens the film's details.
const Earlier = ({ films, onOpen }) => {
    const ref = useReveal()
    return (
        <ul ref={ref} className='grid grid-cols-2 items-start gap-x-[clamp(10px,1.4vw,22px)] gap-y-10 sm:grid-cols-4 lg:grid-cols-6'>
            {films.map((film) => (
                <li key={film.id} className={reveal}>
                    <button type='button' onClick={() => onOpen(film)} aria-haspopup='dialog' className='group block w-full cursor-pointer text-left'>
                        <Poster src={film.poster} sizes='(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 50vw'/>
                        <span className='block pt-3.5 text-[13px] leading-[1.4]'>{film.title} <span className='text-muted'>{film.year}</span></span>
                    </button>
                    <div className='grid gap-1.5 pt-1.5 text-[13px] leading-[1.4]'>
                        <Details {...film}/>
                        <Review review={film.review} spoilers={film.spoilers} short/>
                    </div>
                </li>
            ))}
        </ul>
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
// (who played whom), my review, then more stills. `film` is the open film, or null when it's closed.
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
                            <Details {...film}/>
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

                        <Part title='What I thought'>
                            {film.review.length > 0
                                ? <Review review={film.review} spoilers={film.spoilers}/>
                                : <p className='text-[15px] leading-[1.6] text-muted'>No review, just logged.</p>}
                        </Part>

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

const Films = ({ films }) => {
    const [latest, ...earlier] = films
    const [open, setOpen] = useState(null)  // the film whose details are showing, or null
    return (
        <section aria-label='Films' className='grid gap-20 px-[clamp(16px,5.5vw,88px)] pb-24'>
            {latest
                ? <Latest film={latest} onOpen={setOpen}/>
                : <p className='text-[13px] leading-[1.4] text-muted'>Nothing logged on Letterboxd yet.</p>}

            {earlier.length > 0 && (
                <section aria-labelledby='films-earlier'>
                    <h2 id='films-earlier' className='mb-5 flex items-baseline gap-2 text-[13px] leading-[1.4] font-medium'>
                        Earlier <span className='font-normal text-muted'>{earlier.length}</span>
                    </h2>
                    <Earlier films={earlier} onOpen={setOpen}/>
                </section>
            )}

            {/* TMDB asks every site using its data to say so */}
            {films.some((film) => film.details) && (
                <p className='max-w-[60ch] text-[12px] leading-[1.5] text-muted'>
                    Synopses, cast and stills from <a href='https://www.themoviedb.org' target='_blank' rel='noreferrer' className='underline decoration-step underline-offset-[3px] transition-colors hover:text-ink'>TMDB</a>.
                    This product uses the TMDB API but is not endorsed or certified by TMDB.
                </p>
            )}

            <FilmDetails film={open} onClose={() => setOpen(null)}/>
        </section>
    )
}

export default Films
