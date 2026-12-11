// Everything shown on the home page lives here — swap the placeholders for your own details.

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
export const books = [
    { title: 'Beyond Good and Evil', author: 'Friedrich Nietzsche', cover: '/cover-beyond-good-and-evil.jpg', progress: 0.4 },
    { title: 'Book title', author: 'Author name', cover: null, progress: 0.1 },
]

// Journal entries — the journal tile counts these.
export const journal = []

// Each tile is an object you own that links to a section of the site.
// Caption shows `object`/`detail`, and swaps to `section`/`note` on hover.
// Add a cut-out photo (transparent PNG) to /public and set `image` to its path.
// Set `hoverImage` to fade to a second photo of the object on hover,
// `tucked` to a card hidden behind the object that slides up out of it,
// or `record` to a vinyl hidden in its sleeve that slides half out and spins.
// For a book, set `pages` to [left, right] photos of it open and the cover will swing open on hover.
// `ribbons` are optional bookmarks: [one hanging from the spine, as wide as the open spread;
// one as wide as a page, lying on top of it, that turns over onto the left page as the book opens].
// `width` shrinks a tile to a fraction of its column (default 1); it's centred unless `align` is 'left'.
// `ratio` is the photo's height ÷ width, used for the placeholder until a photo is added.
export const objects = [
    { href: '/skills', image: '/laptop-14-closed.png', hoverImage: '/laptop-14-open-v2.png', ratio: 0.72, width: 0.95, align: 'left', object: 'MacBook Pro', detail: 'space grey, m2, 16gb', section: 'Projects', note: 'what I’ve built' },
    { href: '/listening', image: '/listening-cover.jpg', record: '/vinyl-never-enough.png', ratio: 1, width: 0.85, align: 'left', object: 'Never Enough', detail: 'daniel caesar', section: 'Listening', note: 'on repeat' },
    { href: '/photos', image: '/iphone-16-pro-max.png', ratio: 2.07, width: 0.39, object: 'iPhone 16 Pro Max', detail: 'natural titanium', section: 'Moments captured', note: 'à travers les yeux de James' },
    { href: '/about', image: '/card-holder.png', tucked: '/id-card.png', ratio: 0.73, width: 0.35, object: 'Card holder', detail: 'thom browne, pebble grain', section: 'About', note: 'who I am' },
    { href: '/reading', image: '/book-beyond-good-and-evil.png', ratio: 1.6, width: 0.58, object: 'Beyond Good and Evil', detail: 'friedrich nietzsche', section: 'Reading', note: `${books.length} on the go` },
    { href: '/films', image: null, ratio: 1.4, width: 0.55, object: 'A favourite film', detail: 'year', section: 'Films', note: 'last watched' },
    { href: '/journal', image: '/journal-cover-v2.png', pages: ['/journal-page-left.png', '/journal-page-right.png'], ribbons: ['/journal-ribbon-2.png', '/journal-ribbon-black.png'], ratio: 2.01, width: 0.35, object: 'Hobonichi Techo Weeks', detail: 'black argyle', section: 'Journal', note: `${journal.length} ${journal.length === 1 ? 'entry' : 'entries'}` },
]

export const contact = [
    { href: `mailto:${profile.email}`, label: 'Mail' },
    { href: 'https://github.com/JLeTien', label: 'GitHub' },
    { href: 'https://www.linkedin.com/in/JamesLeTien', label: 'LinkedIn' },
    { href: profile.resume, label: 'Résumé' },
]
