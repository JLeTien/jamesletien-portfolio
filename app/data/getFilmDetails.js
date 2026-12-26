import { cacheLife } from 'next/cache'

// What a film is about, who made it, who's in it and stills from it, from TMDB (The Movie Database, where Letterboxd gets
// its own film data). The Letterboxd feed gives each film's TMDB id. TMDB needs a free key: put the API Read Access Token
// (or the shorter API key) in the TMDB_TOKEN environment variable, in Vercel's project settings and in .env.local to work
// locally. Without one, films show only what Letterboxd gives.
const api = 'https://api.themoviedb.org/3'
const image = (size, path) => path ? `https://image.tmdb.org/t/p/${size}${path}` : null

// How many of the cast, in billing order, and how many stills to show.
const castCount = 6
const stillCount = 4

// The names of the crew with one of these jobs, each once.
const crew = (credits, jobs) => [...new Set((credits?.crew ?? []).filter((person) => jobs.includes(person.job)).map((person) => person.name))]

const shape = (movie) => {
    // stills without any title text laid over them, the most liked first
    const stills = (movie.images?.backdrops ?? [])
        .filter((still) => still.iso_639_1 == null)
        .sort((a, b) => b.vote_average - a.vote_average)
        .map((still) => still.file_path)
    const [hero = movie.backdrop_path, ...rest] = stills
    return {
        overview: movie.overview || null,
        tagline: movie.tagline || null,
        released: movie.release_date || null,
        runtime: movie.runtime || null,
        genres: (movie.genres ?? []).map((genre) => genre.name),
        directors: crew(movie.credits, ['Director']),
        writers: crew(movie.credits, ['Screenplay', 'Writer']),
        source: crew(movie.credits, ['Novel', 'Book', 'Comic Book', 'Short Story']),
        cast: [...(movie.credits?.cast ?? [])]
            .sort((a, b) => a.order - b.order)
            .slice(0, castCount)
            .map((person) => ({ name: person.name, character: person.character || null, photo: image('w185', person.profile_path) })),
        still: image('w1280', hero),
        stills: rest.slice(0, stillCount).map((path) => image('w780', path)),
        link: `https://www.themoviedb.org/movie/${movie.id}`,
    }
}

// Ask TMDB for `path` with these `params`, and get back its JSON. The short API key goes in the address;
// the longer read access token is sent as a bearer token.
const ask = async (key, path, params) => {
    const shortKey = /^[\da-f]{32}$/i.test(key)
    const url = new URL(api + path)
    for (const [name, value] of Object.entries({ ...params, ...(shortKey ? { api_key: key } : {}) })) url.searchParams.set(name, value)
    const response = await fetch(url, { headers: shortKey ? {} : { Authorization: `Bearer ${key}` } })
    if (!response.ok) throw new Error(`TMDB answered ${response.status}`)
    return response.json()
}

// One film's details, or null when there's no key, no id or TMDB can't be reached. They hardly change, so each is kept for days.
export async function getFilmDetails(tmdbId) {
    'use cache'
    const key = process.env.TMDB_TOKEN
    if (!key || !tmdbId) {
        cacheLife('hours')
        return null
    }
    try {
        const details = shape(await ask(key, `/movie/${tmdbId}`, { append_to_response: 'credits,images', include_image_language: 'null,en', language: 'en-US' }))
        cacheLife('days')
        return details
    } catch (error) {
        console.error(`Could not read TMDB's details for film ${tmdbId}:`, error)
        cacheLife('minutes')
        return null
    }
}

// A film's TMDB id and poster, found by its title and year (for films that only come with those, like my watchlist),
// or null when there's no key, no match or TMDB can't be reached.
export async function findFilm(title, year) {
    'use cache'
    const key = process.env.TMDB_TOKEN
    if (!key) {
        cacheLife('hours')
        return null
    }
    try {
        const { results = [] } = await ask(key, '/search/movie', { query: title, ...(year ? { year } : {}), language: 'en-US' })
        const film = results[0]
        cacheLife('days')
        return film ? { tmdb: String(film.id), poster: image('w500', film.poster_path) } : null
    } catch (error) {
        console.error(`Could not find "${title}" on TMDB:`, error)
        cacheLife('minutes')
        return null
    }
}

// The films with each one's details alongside, as `details` (null where there are none).
export const withDetails = (films) => Promise.all(films.map(async (film) => ({ ...film, details: await getFilmDetails(film.tmdb) })))
