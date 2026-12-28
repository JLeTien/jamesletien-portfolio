import Image from 'next/image'
import Equivalent from './Equivalent'

// The top of the Films page: a couple of sentences about the films I've watched lately. They name my three
// highest-rated films, with small posters dropped into the line, and say how long I've spent watching and what
// that time is like ("longer than all three extended Lord of the Rings films"; a button swaps in another way).
// It all comes from the diary entries Letterboxd's feed holds (see getFilms.js), so it covers the films I've
// watched lately rather than every film I've ever logged; the label above says how many entries.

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

// The genre most of the films share.
const mostlyGenre = (films) => {
    const genres = new Map()
    for (const film of distinct(films)) for (const genre of film.details?.genres ?? []) genres.set(genre, (genres.get(genre) ?? 0) + 1)
    return [...genres].sort((a, b) => b[1] - a[1])[0]?.[0]
}

// A film in a series by the part of its title after the series' name ("The Hunger Games: Catching Fire" as
// "Catching Fire"), so it reads well in a sentence. Titles where that part means nothing alone, like
// "Dune: Part Three" or "Mission: Impossible", stay whole.
const shortTitle = (title) => {
    const [, after] = title.split(/: (.+)/)
    return after && after.split(' ').length > 1 && !/^(part|chapter|volume|vol\.)\b/i.test(after) ? after : title
}

// Ways of picturing a stretch of minutes, for the button to go through. The film marathons are the extended
// Lord of the Rings trilogy (726 minutes) and the eight Harry Potter films (1179); walking is at 5 km an hour,
// a heart beats 70 times a minute, and a night's sleep is 8 hours.
const marathons = [
    { minutes: 726, what: 'all three extended Lord of the Rings films' },
    { minutes: 1179, what: 'all eight Harry Potter films' },
]
const counted = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const pictured = (minutes) => {
    const ways = []
    for (const { minutes: runs, what } of marathons) {
        if (minutes >= runs) ways.push(`longer than ${what} back to back`)
        else if (minutes >= runs * 0.6) ways.push(`${Math.floor((minutes / runs) * 100)}% of the way through ${what}`)
    }
    const nights = Math.round(minutes / 480)
    ways.push(nights <= 1 ? 'about a night’s sleep' : `about ${counted[nights] ?? nights} nights’ sleep`)
    ways.push(`enough time to walk ${Math.round((minutes / 60) * 5)} km`)
    ways.push(`about ${(Math.round((minutes * 70) / 1000) * 1000).toLocaleString('en-AU')} heartbeats`)
    return ways
}

const Ink = ({ children }) => <span className='text-ink'>{children}</span>

// A film's name in the sentence, a small poster just before it, linking to the film on Letterboxd.
const Named = ({ film }) => (
    <a href={film.link} target='_blank' rel='noreferrer' title={film.title} className='group key-name inline whitespace-nowrap'>
        {film.poster && <Image src={film.poster} alt='' width={60} height={90} className='mr-[0.25em] inline-block h-[1.15em] w-auto -translate-y-[0.08em] rounded-[3px] align-middle transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-125 motion-reduce:transition-none'/>}
        <span data-key className='text-ink underline decoration-step decoration-2 underline-offset-[0.18em] transition-colors group-hover:decoration-blue-600'>{shortTitle(film.title)}</span>
    </a>
)

// "A", "A and B", "A, B and C"
const listed = (films) => films.map((film, i) => (
    <span key={film.id}>
        {i > 0 && (i === films.length - 1 ? ' and ' : ', ')}
        <Named film={film}/>
    </span>
))

const FilmHighlights = ({ films }) => {
    if (films.length === 0) return null
    const top = topRated(films)
    const minutes = films.reduce((sum, film) => sum + (film.details?.runtime ?? 0), 0)
    const genre = mostlyGenre(films)
    return (
        <section aria-labelledby='films-lately' className='px-[clamp(16px,5.5vw,88px)] pb-20'>
            <h2 id='films-lately' className='mb-5 text-[13px] leading-[1.4] font-medium'>
                Lately <span className='font-normal text-muted'>· from my last {films.length} diary {films.length === 1 ? 'entry' : 'entries'}</span>
            </h2>
            <p className='max-w-[32ch] text-[clamp(1.5rem,0.9rem+2.4vw,3.1rem)] leading-[1.22] font-medium tracking-[-0.03em] text-muted'>
                {top.length > 0 && <>My {top.length === 1 ? 'favourite is' : 'favourites are'} {listed(top)}. </>}
                {minutes > 0
                    ? <>I’ve spent <span className='whitespace-nowrap text-ink'>{length(minutes)}</span> watching <Ink>{films.length} {films.length === 1 ? 'film' : 'films'}</Ink>{genre && <>, mostly <Ink>{genre}</Ink></>}. That’s <Equivalent ways={pictured(minutes)}/>.</>
                    : <>I’ve watched <Ink>{films.length} {films.length === 1 ? 'film' : 'films'}</Ink>{genre && <>, mostly <Ink>{genre}</Ink></>}.</>}
            </p>
        </section>
    )
}

export default FilmHighlights
