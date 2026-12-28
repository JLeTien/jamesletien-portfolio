import { cacheLife } from 'next/cache'
import { decode } from './getFilms'
import { findFilm, getFilmDetails } from './getFilmDetails'
import { keepCopy, lastCopy } from './lastCopy'

// The films on my Letterboxd watchlist, newest added first. Letterboxd has no feed for a watchlist, so this reads the
// public watchlist page (and any further pages), which lists each film's name, year and link; the poster and details
// come from TMDB (see getFilmDetails.js). Add a film to the watchlist on Letterboxd and it shows up here within the hour.
const user = 'jamesletien'
const page = (n) => `https://letterboxd.com/${user}/watchlist/${n > 1 ? `page/${n}/` : ''}`
const maxPages = 10

// The value of `name` in an HTML tag's attributes.
const attribute = (tag, name) => {
    const value = tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
    return value == null ? null : decode(value)
}

// Each film's poster on the page is a tag like <div data-component-class="LazyPoster" data-item-name="Dune (2021)" ...>.
const parse = (html) => [...html.matchAll(/<div[^>]*data-component-class="LazyPoster"[^>]*>/g)]
    .map(([tag]) => {
        const name = attribute(tag, 'data-item-name') ?? ''
        const [, title = name, year = null] = name.match(/^(.*) \((\d{4})\)$/) ?? []
        const link = attribute(tag, 'data-item-link')
        return { slug: attribute(tag, 'data-item-slug'), title, year, link: link && `https://letterboxd.com${link}` }
    })
    .filter((film) => film.slug && film.title)

// The watchlist as Letterboxd lists it, or the last copy read (see lastCopy.js) when it can't be read.
async function getEntries() {
    'use cache'
    try {
        const films = []
        for (let n = 1; n <= maxPages; n++) {
            const response = await fetch(page(n))
            if (!response.ok) throw new Error(`Letterboxd answered ${response.status}`)
            const html = await response.text()
            films.push(...parse(html))
            if (!html.includes(`/watchlist/page/${n + 1}/`)) break
        }
        await keepCopy('watchlist', films)
        cacheLife('hours')
        return films
    } catch (error) {
        // show the last good copy, and try again soon rather than holding it for an hour
        console.error('Could not read the Letterboxd watchlist:', error)
        cacheLife('minutes')
        return lastCopy('watchlist')
    }
}

// Each watchlist film shaped like a diary film (see getFilms.js), so the page can show both the same way,
// with `watchlist` set and `added` its place in the list (0 is the newest).
export async function getWatchlist() {
    const entries = await getEntries()
    return Promise.all(entries.map(async ({ slug, title, year, link }, added) => {
        const found = await findFilm(title, year)
        return {
            id: `watchlist-${slug}`, title, year, link, added, watchlist: true,
            poster: found?.poster ?? null, tmdb: found?.tmdb ?? null, details: await getFilmDetails(found?.tmdb),
            watched: null, logged: null, rating: null, liked: false, rewatch: false, review: [], spoilers: false,
        }
    }))
}
