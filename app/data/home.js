// Everything shown on the home page lives here — swap the placeholders for your own details.

// The content itself is in /content/home.json and /content/books.json, so it can be edited at /admin.
// Journal entries live in journal.js; the journal tile counts them.
import { posts as journal } from './journal'
import home from '../../content/home.json'
import bookList from '../../content/books.json'

export const profile = home.profile

// Books I'm currently reading. Add a cover image to /public and set `cover` to its path.
// `progress` is how far through you are, from 0 to 1 — leave it out to hide the bar.
// Set `tbr: true` for a book you haven't started yet: it's labelled "To be read" and isn't counted as on the go.
// Set `read` to the year you finished a book (e.g. `read: 2025`): it's listed under Read with that year, newest first,
// and isn't counted as on the go either.
// `genres` lists any of 'fiction', 'non-fiction', 'psychology', 'philosophy' and 'design'; the Reading page filters by them.
// On the Reading page's shelf, `size` is the book's real [height, width, thickness] in mm, and books are scaled
// to it; without one, `thickness` is the spine width in pixels (default 32). `spine` sets the spine's colour
// (by default it's taken from the cover).
// Clicking a book on the Reading page opens its details: `publisher` is the publisher of my copy, `published` the year
// the book first came out, and `translator` who translated it, if anyone. Each one is left out if it isn't set.
// `summary` is a sentence or two on what the book is about, and `review` is a few lines on how I found it; in either,
// a blank line starts a new paragraph.
// Once a book is read, `rating` (0 to 5, in halves) shows as stars under its cover, and `take` is my view of it
// in a line, shown under that. Both are left out if they aren't set.
export const books = bookList

// Books started but not finished; the reading tile counts them and fans their covers out from behind its own.
const onTheGo = books.filter((book) => !book.tbr && !book.read)

// Each tile is an object you own that links to a section of the site.
// Caption shows `object`/`detail`, and swaps to `section`/`note` on hover.
// Add a cut-out photo (transparent PNG) to /public and set `image` to its path.
// Set `hoverImage` to fade to a second photo of the object on hover,
// `tucked` to a card hidden behind the object that slides up out of it,
// or `record` to a vinyl hidden in its sleeve that slides half out and spins.
// `spread` is a list of book covers stacked behind the object that fan out to its right on hover.
// Set `shake` to rattle the object on hover, like shaking a blind box to guess what's inside.
// For a book, set `pages` to [left, right] photos of it open and the cover will swing open on hover.
// `ribbons` are optional bookmarks: [one hanging from the spine, as wide as the open spread;
// one as wide as a page, lying on top of it, that turns over onto the left page as the book opens].
// `column` is which of the three desktop columns the tile hangs in (0 left, 1 middle, 2 right), and `stack` where it
// comes down that column (lower first; by default its place in this list, so 10 puts it below the rest).
// `width` shrinks a tile to a fraction of its column (default 1); it's centred unless `align` is 'left' or 'right'.
// `nudge` moves it sideways from there, a fraction of its column's width (-0.05 a little left, 0.05 a little right).
// `rise` pulls it up into the gap above it, a fraction of that gap (0.5 halves it, 1 closes it, more pulls it up beside the tile above; below 0 pushes it down). Both are desktop only,
// as phones have their own `shift` and `drop`.
// On phones the wall is one line down the middle, set by `mobile`: its `width`, then `order` (where it comes),
// `shift` (nudged off centre, a fraction of the screen: -0.08 a little left, 0.08 a little right), `beside` (shares
// a row with the next tile) and `drop` (moved down, or up when negative, a fraction of the row's width: in a pair, so
// the two sit at different heights; on its own, to sit closer to the tile above).
// `ratio` is the photo's height ÷ width, used for the placeholder until a photo is added.
// Set `hidden: true` to take a tile off the wall for now without losing its details.
// The Films tile isn't listed here: ObjectWall adds it last, built from my latest Letterboxd watch.
// The journal and reading tiles' notes, and the covers fanned out behind the reading tile, are worked out here.
export const objects = home.objects.filter((object) => !object.hidden).map((object) => {
    if (object.href === '/journal') return { ...object, note: `${journal.length} ${journal.length === 1 ? 'entry' : 'entries'}` }
    if (object.href === '/reading') return {
        ...object,
        spread: onTheGo.map((book) => book.cover).filter((cover) => cover && cover !== object.image),
        note: `${onTheGo.length} on the go`,
    }
    return object
})

export const contact = [
    { href: `mailto:${profile.email}`, label: 'Mail' },
    { href: 'https://github.com/JLeTien', label: 'GitHub' },
    { href: 'https://www.linkedin.com/in/JamesLeTien', label: 'LinkedIn' },
    { href: profile.resume, label: 'Résumé' },
]
