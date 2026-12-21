// Everything shown on the home page lives here — swap the placeholders for your own details.

// Journal entries live in journal.js; the journal tile counts them.
import { posts as journal } from './journal'

export const profile = {
    name: 'James Le Tien',
    role: 'Software engineer',
    location: 'Australia',
    current: 'currently at Boeing Defence Australia',
    email: 'jamesletien3@gmail.com',
    resume: '/James_LeTien_CV_2026.pdf',
}

// Books I'm currently reading. Add a cover image to /public and set `cover` to its path.
// `progress` is how far through you are, from 0 to 1 — leave it out to hide the bar.
// Set `tbr: true` for a book you haven't started yet: it's labelled "To be read" and isn't counted as on the go.
// Set `read` to the year you finished a book (e.g. `read: 2025`): it's listed under Read with that year, newest first,
// and isn't counted as on the go either.
// `genres` lists any of 'fiction', 'non-fiction', 'psychology' and 'philosophy'; the Reading page filters by them.
// On the Reading page's shelf, `size` is the book's real [height, width, thickness] in mm, and books are scaled
// to it; without one, `thickness` is the spine width in pixels (default 32). `spine` sets the spine's colour
// (by default it's taken from the cover).
// Clicking a book on the Reading page opens its details: `publisher` is the publisher of my copy, `published` the year
// the book first came out, and `translator` who translated it, if anyone. Each one is left out if it isn't set.
// `summary` is a sentence or two on what the book is about, and `review` is a few lines on how I found it; in either,
// a blank line starts a new paragraph.
export const books = [
    { title: 'Beyond Good and Evil', author: 'Friedrich Nietzsche', cover: '/cover-beyond-good-and-evil-hq.jpg', progress: 0.1, genres: ['non-fiction', 'philosophy'], summary: 'Nietzsche takes apart the moral and philosophical certainties of his day, arguing that our ideas of good and evil are inherited prejudices rather than truths, and calls for free spirits who create their own values.', publisher: 'Penguin Classics', published: 1886, translator: 'R. J. Hollingdale', review: '', size: [174, 113, 33] },
    { title: 'Sapiens', author: 'Yuval Noah Harari', cover: '/cover-sapiens.jpg', read: 2025, genres: ['non-fiction'], summary: 'A sweeping history of our species, from the cognitive revolution that set Homo sapiens apart, through farming, money, empires and religion, to the scientific revolution, and how shared stories let millions of strangers work together.', publisher: 'Harvill Secker', published: 2011, review: '', size: [236, 160, 36] },
    { title: 'The Dream of a Ridiculous Man', author: 'Fyodor Dostoevsky', cover: '/cover-dream-of-a-ridiculous-man-hq.jpg', read: 2026, genres: ['fiction', 'philosophy'], summary: 'A man who has decided to kill himself falls asleep and dreams of an innocent world untouched by sin, which he goes on to corrupt. He wakes determined to live and to preach love.', publisher: 'Penguin Archive', published: 1877, translator: 'Ronald Meyer', review: '', size: [181, 111, 10] },
    { title: 'Atomic Habits', author: 'James Clear', cover: '/cover-atomic-habits-hq.jpg', read: 2025, genres: ['non-fiction', 'psychology'], summary: 'A practical guide to building good habits and breaking bad ones through tiny changes that compound over time, built around four rules: make it obvious, attractive, easy and satisfying.', publisher: 'Cornerstone Press', published: 2018, review: '', size: [234, 152, 25] },
    { title: 'Status Anxiety', author: 'Alain de Botton', cover: '/cover-status-anxiety-hq.jpg', read: 2026, genres: ['non-fiction', 'philosophy', 'psychology'], summary: 'Why we worry so much about how others see us, where that worry comes from, and the ways philosophy, art, politics, religion and bohemia have offered to ease it.', publisher: 'Penguin', published: 2004, review: '', size: [198, 129, 18] },
    { title: 'I Who Have Never Known Men', author: 'Jacqueline Harpman', cover: '/cover-i-who-have-never-known-men.webp', progress: 0.1, genres: ['fiction'], summary: 'Forty women are held in an underground cage, watched by silent guards, with no memory of how they got there. The youngest, who has known nothing else, tells what happens when they escape into an empty world.', publisher: 'Transit Books', published: 1995, translator: 'Ros Schwartz', review: '', size: [197, 129, 13] },
    { title: 'Hyperpolitics', author: 'Anton Jäger', cover: '/cover-hyperpolitics-hq.jpg', tbr: true, genres: ['non-fiction'], summary: 'Jäger argues we live in an age where everything is political and people are more outraged and engaged than ever, yet that energy rarely turns into lasting organisation or change.', publisher: 'Verso', published: 2023, review: '', size: [198, 129, 8] },
    { title: 'Fight Right', author: 'Julie Schwartz Gottman & John Gottman', cover: '/cover-fight-right-hq.jpg', tbr: true, genres: ['non-fiction', 'psychology'], summary: 'Drawing on decades of research with couples, the Gottmans explain why partners fight, what most arguments are really about, and how to start, have and repair conflict so it brings you closer.', publisher: 'Penguin Life', published: 2024, review: '', size: [234, 155, 25] },
]

// Books started but not finished; the reading tile counts them and fans their covers out from behind its own.
const onTheGo = books.filter((book) => !book.tbr && !book.read)
const readingCover = '/cover-i-who-have-never-known-men.webp'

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
// `width` shrinks a tile to a fraction of its column (default 1); it's centred unless `align` is 'left' or 'right'.
// On phones the wall is one column, and `mobile` overrides `width` and `align` there.
// `ratio` is the photo's height ÷ width, used for the placeholder until a photo is added.
// The Films tile isn't listed here: ObjectWall adds it last, built from my latest Letterboxd watch.
export const objects = [
    { href: '/projects', image: '/laptop-14-closed.png', hoverImage: '/laptop-14-open-v2.png', ratio: 0.72, width: 0.95, align: 'left', object: 'MacBook Pro', detail: 'space grey, m2, 16gb', section: 'Projects', note: 'what I’ve built', mobile: { width: 0.85, align: 'left' } },
    { href: '/listening', image: '/listening-cover.jpg', record: '/vinyl-never-enough.png', ratio: 1, width: 0.85, align: 'left', object: 'Never Enough', detail: 'daniel caesar', section: 'Listening', note: 'on repeat', mobile: { width: 0.62, align: 'left' } },
    { href: '/photos', image: '/iphone-16-pro-max-landscape-v3.png', ratio: 0.485, width: 0.72, align: 'right', object: 'iPhone 16 Pro Max', detail: 'natural titanium', section: 'Moments captured', note: 'à travers les yeux de James', mobile: { width: 0.7, align: 'right' } },
    { href: '/journal', image: '/journal-cover-v2.png', pages: ['/journal-page-left.png', '/journal-page-right.png'], ribbons: ['/journal-ribbon-2.png', '/journal-ribbon-black.png'], ratio: 2.01, width: 0.33, object: 'Hobonichi Techo Weeks', detail: 'black argyle', section: 'Journal', note: `${journal.length} ${journal.length === 1 ? 'entry' : 'entries'}`, mobile: { width: 0.36, align: 'left' } },
    { href: '/about', image: '/card-holder.png', tucked: '/id-card.png', ratio: 0.73, width: 0.6, object: 'Card holder', detail: 'thom browne, pebble grain', section: 'About', note: 'who I am', mobile: { width: 0.58, align: 'right' } },
    { href: '/reading', image: readingCover, spread: onTheGo.map((book) => book.cover).filter((cover) => cover && cover !== readingCover), ratio: 1.524, width: 0.5, object: 'I Who Have Never Known Men', detail: 'jacqueline harpman', section: 'Reading', note: `${onTheGo.length} on the go`, mobile: { width: 0.48, align: 'left' } },
    { href: '/collection', image: '/hirono-le-petit-prince-box.png', shake: true, ratio: 1.271, width: 0.42, object: 'Hirono × Le Petit Prince', detail: 'pop mart blind box', section: 'Collection', note: 'figures I’ve collected', mobile: { width: 0.44, align: 'right' } },
]

export const contact = [
    { href: `mailto:${profile.email}`, label: 'Mail' },
    { href: 'https://github.com/JLeTien', label: 'GitHub' },
    { href: 'https://www.linkedin.com/in/JamesLeTien', label: 'LinkedIn' },
    { href: profile.resume, label: 'Résumé' },
]
