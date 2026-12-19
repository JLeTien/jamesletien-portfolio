'use client'

import Image from 'next/image'
import { useReveal, reveal } from './useReveal'

// Letterboxd posters are 2:3.
const poster = { width: 600, height: 900 }

const stars = (rating) => '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '')

// `watched` is a plain YYYY-MM-DD day, so read it in UTC to keep it the same day everywhere.
const day = (watched) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${watched}T00:00:00Z`))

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

const Poster = ({ src, title, link, sizes, className = '' }) => (
    <a href={link} target='_blank' rel='noreferrer' aria-label={`${title} on Letterboxd`}
    className={`block overflow-hidden rounded-sm bg-step transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 motion-reduce:transition-none ${className}`}>
        {src
            ? <Image src={src} alt='' {...poster} sizes={sizes} className='h-auto w-full'/>
            : <span className='block aspect-[2/3]'/>}
    </a>
)

// The latest watch, large, with its whole review; on wider screens the poster stays in view beside a long one.
const Latest = ({ film }) => (
    <article aria-labelledby='film-latest' className='grid items-start gap-x-[clamp(20px,3vw,48px)] gap-y-6 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]'>
        <Poster src={film.poster} title={film.title} link={film.link} sizes='(min-width: 640px) 240px, 60vw' className='w-[min(15rem,60vw)] sm:sticky sm:top-24 sm:w-full'/>
        <div className='grid gap-4 sm:pt-1'>
            <p className='text-[13px] leading-[1.4] text-muted'>Latest watch</p>
            <h2 id='film-latest' className='text-[clamp(1.5rem,1.1rem+1.3vw,2.25rem)] leading-[1.1] font-medium tracking-[-0.03em]'>
                {film.title} <span className='font-normal text-muted'>{film.year}</span>
            </h2>
            <Details {...film}/>
            <Review review={film.review} spoilers={film.spoilers}/>
            <a href={film.link} target='_blank' rel='noreferrer' className='w-fit text-[13px] leading-[1.4] text-muted transition-colors hover:text-ink'>
                View on Letterboxd ↗
            </a>
        </div>
    </article>
)

// Every earlier watch as a poster with its details and the start of its review.
const Earlier = ({ films }) => {
    const ref = useReveal()
    return (
        <ul ref={ref} className='grid grid-cols-2 items-start gap-x-[clamp(10px,1.4vw,22px)] gap-y-10 sm:grid-cols-4 lg:grid-cols-6'>
            {films.map((film) => (
                <li key={film.id} className={reveal}>
                    <Poster src={film.poster} title={film.title} link={film.link} sizes='(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 50vw'/>
                    <div className='grid gap-1.5 pt-3.5 text-[13px] leading-[1.4]'>
                        <p>{film.title} <span className='text-muted'>{film.year}</span></p>
                        <Details {...film}/>
                        <Review review={film.review} spoilers={film.spoilers} short/>
                    </div>
                </li>
            ))}
        </ul>
    )
}

const Films = ({ films }) => {
    const [latest, ...earlier] = films
    return (
        <section aria-label='Films' className='grid gap-20 px-[clamp(16px,5.5vw,88px)] pb-24'>
            {latest
                ? <Latest film={latest}/>
                : <p className='text-[13px] leading-[1.4] text-muted'>Nothing logged on Letterboxd yet.</p>}

            {earlier.length > 0 && (
                <section aria-labelledby='films-earlier'>
                    <h2 id='films-earlier' className='mb-5 flex items-baseline gap-2 text-[13px] leading-[1.4] font-medium'>
                        Earlier <span className='font-normal text-muted'>{earlier.length}</span>
                    </h2>
                    <Earlier films={earlier}/>
                </section>
            )}
        </section>
    )
}

export default Films
