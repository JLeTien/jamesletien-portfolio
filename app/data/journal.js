// Journal entries: ideas, and things I've learnt, on whatever I've been thinking about.
//
// Each entry needs:
//   slug      the end of its address, e.g. 'on-arguing-well' → /journal/on-arguing-well
//   title     the headline
//   category  a key from `categories` below
//   date      the day it was published, 'YYYY-MM-DD'
//   summary   one or two sentences, shown in the list and under the title
//   body      the writing, as a list of blocks:
//               'plain text'                  a paragraph
//               { heading: 'text' }           a subheading
//               { quote: 'text', by: 'who' }  a pulled-out quote (`by` is optional)
//               { list: ['one', 'two'] }      a bulleted list
// And may have:
//   updated   the day it was last changed, 'YYYY-MM-DD', shown beside the date
//   sources   links for further reading: [{ label: 'Name of the piece', href: 'https://…' }]
//   draft     true tags it TBC; take it off once the entry is finished
//   unlisted  true gives it a page but leaves it off the Journal page, the home tile's count and links from other
//             entries, and asks search engines not to list it: only someone you send the link to will find it
//
// Reading time is worked out from the body, and entries are sorted newest first, so order here doesn't matter.

// `tape` is the colour of the strip of tape that pins an entry in that category to the Journal page.
export const categories = [
    { key: 'tech', label: 'Tech', tape: 'rgb(37 99 235 / 0.32)' },
    { key: 'relationships', label: 'Relationships', tape: 'rgb(225 29 72 / 0.28)' },
    { key: 'life', label: 'Life', tape: 'rgb(101 163 13 / 0.32)' },
    { key: 'world', label: 'World', tape: 'rgb(5 150 105 / 0.3)' },
    { key: 'politics', label: 'Politics', tape: 'rgb(217 119 6 / 0.34)' },
    { key: 'ideas', label: 'Ideas', tape: 'rgb(124 58 237 / 0.28)' },
    { key: 'culture', label: 'Culture', tape: 'rgb(13 148 136 / 0.3)' },
]

// The entries themselves are in /content/journal.json, so they can be edited at /admin.
import entries from '../../content/journal.json'

// Roughly 220 words a minute, counting every block's text.
const words = (block) => typeof block === 'string'
    ? block
    : [block.heading, block.quote, block.by, ...(block.list ?? [])].filter(Boolean).join(' ')
const readingMinutes = (body) => Math.max(1, Math.round(body.map(words).join(' ').split(/\s+/).length / 220))

// Every entry, unlisted ones included, newest first. Only an entry's own page uses this.
export const everyPost = entries
    .map((entry) => ({ ...entry, minutes: readingMinutes(entry.body) }))
    .sort((a, b) => b.date.localeCompare(a.date))

// The entries anyone browsing the site can find.
export const posts = everyPost.filter((entry) => !entry.unlisted)

// Just what a card on the journal page shows, so an entry's writing isn't sent along with the list.
export const cards = posts.map(({ slug, title, category, date, summary, draft, minutes }) => ({ slug, title, category, date, summary, draft, minutes }))

export const categoryLabel = (key) => categories.find((category) => category.key === key)?.label ?? key
