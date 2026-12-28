import { cacheLife } from 'next/cache'
import { keepCopy, lastCopy } from './lastCopy'

// Films come straight from the Letterboxd diary feed, so nothing is copied into the site:
// log a film (with a review, if you like) on Letterboxd and it shows up here within the hour.
// The feed holds the latest 50 or so diary entries; anything older drops off the page.
// When the feed can't be read, the page shows the last copy that was (see lastCopy.js).
const feed = 'https://letterboxd.com/jamesletien/rss/'

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
export const decode = (text) => text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, code) =>
    code[0] === '#'
        ? String.fromCodePoint(code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1)))
        : entities[code.toLowerCase()] ?? match)

// The text inside an item's <tag> (which may carry attributes, like <guid isPermaLink="false">).
const field = (item, tag) => {
    const value = item.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`))?.[1].trim()
    return value == null ? null : decode(value.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1'))
}

// The description is the poster, then either the review's paragraphs or a "Watched on …" line when there's no review.
const readReview = (description) => {
    const paragraphs = [...description.matchAll(/<p>([\s\S]*?)<\/p>/g)]
        .map(([, html]) => html)
        .filter((html) => !html.includes('<img'))
    const spoilers = paragraphs.some((html) => /This review may contain spoilers/i.test(html))
    const text = paragraphs
        .filter((html) => !/This review may contain spoilers/i.test(html))
        .map((html) => decode(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).trim())
        .filter(Boolean)
    const review = text.length === 1 && /^Watched on .+\.$/.test(text[0]) ? [] : text
    return { review, spoilers }
}

const parse = (xml) => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => item)
    .filter((item) => item.includes('<letterboxd:filmTitle>'))  // skip new lists and other non-film activity
    .map((item) => {
        const description = item.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? ''
        const rating = field(item, 'letterboxd:memberRating')
        return {
            id: field(item, 'guid'),
            title: field(item, 'letterboxd:filmTitle'),
            tmdb: field(item, 'tmdb:movieId'),  // for its details from TMDB (getFilmDetails.js)
            year: field(item, 'letterboxd:filmYear'),
            link: field(item, 'link'),
            poster: description.match(/<img src="([^"]+)"/)?.[1] ?? null,
            watched: field(item, 'letterboxd:watchedDate'),
            logged: new Date(field(item, 'pubDate')).getTime(),
            rating: rating ? Number(rating) : null,
            liked: field(item, 'letterboxd:memberLike') === 'Yes',
            rewatch: field(item, 'letterboxd:rewatch') === 'Yes',
            ...readReview(description),
        }
    })
    // newest watch first; films watched the same day keep the order they were logged in
    .sort((a, b) => (b.watched ?? '').localeCompare(a.watched ?? '') || b.logged - a.logged)

export async function getFilms() {
    'use cache'
    try {
        const response = await fetch(feed)
        if (!response.ok) throw new Error(`Letterboxd answered ${response.status}`)
        const films = parse(await response.text())
        // the diary is never really empty, so an empty feed means Letterboxd sent something else
        if (films.length === 0) throw new Error('Letterboxd sent a feed with no films in it')
        await keepCopy('films', films)
        cacheLife('hours')
        return films
    } catch (error) {
        // show the last good copy, and try again soon rather than holding it for an hour
        console.error('Could not read the Letterboxd feed:', error)
        cacheLife('minutes')
        return lastCopy('films')
    }
}
