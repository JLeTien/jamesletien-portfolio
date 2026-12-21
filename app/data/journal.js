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
//   draft     true marks it as a placeholder; take it off once the entry is written
//
// Reading time is worked out from the body, and entries are sorted newest first, so order here doesn't matter.

// `tape` is the colour of the strip of tape that pins an entry in that category to the Journal page.
export const categories = [
    { key: 'tech', label: 'Tech', tape: 'rgb(37 99 235 / 0.32)' },
    { key: 'relationships', label: 'Relationships', tape: 'rgb(225 29 72 / 0.28)' },
    { key: 'world', label: 'World', tape: 'rgb(5 150 105 / 0.3)' },
    { key: 'politics', label: 'Politics', tape: 'rgb(217 119 6 / 0.34)' },
    { key: 'ideas', label: 'Ideas', tape: 'rgb(124 58 237 / 0.28)' },
    { key: 'culture', label: 'Culture', tape: 'rgb(13 148 136 / 0.3)' },
]

const entries = [
    {
        slug: 'what-shipping-a-side-project-taught-me',
        title: 'What shipping a side project taught me',
        category: 'tech',
        date: '2026-12-14',
        summary: 'Placeholder. A few lessons from taking something from an idea to something people can actually use.',
        draft: true,
        body: [
            'Placeholder. Open with the moment or question that made you want to write this.',
            { heading: 'Where it started' },
            'Placeholder. Set the scene: what you were building, and why.',
            { heading: 'What I got wrong' },
            'Placeholder. The mistakes are usually the most useful part to read.',
            { list: ['Placeholder lesson one', 'Placeholder lesson two', 'Placeholder lesson three'] },
            { heading: 'What I’d do next time' },
            'Placeholder. Close with what you’d tell someone starting the same thing.',
        ],
    },
    {
        slug: 'on-arguing-well',
        title: 'On arguing well',
        category: 'relationships',
        date: '2026-11-30',
        summary: 'Placeholder. Notes on disagreeing with people you care about without it turning into a fight.',
        draft: true,
        body: [
            'Placeholder. Start with what got you thinking about this.',
            { quote: 'Placeholder. A line from something you read that stuck with you.', by: 'Author, Book' },
            'Placeholder. What the idea is, in your own words.',
            { heading: 'Trying it out' },
            'Placeholder. What happened when you put it into practice.',
        ],
    },
    {
        slug: 'the-year-in-world-news',
        title: 'The year in world news, and what stayed with me',
        category: 'world',
        date: '2026-11-12',
        summary: 'Placeholder. The stories from around the world I kept coming back to, and why.',
        draft: true,
        body: [
            'Placeholder. A short introduction to the year as you saw it.',
            { heading: 'The first story' },
            'Placeholder. What happened, and what you took from it.',
            { heading: 'The second story' },
            'Placeholder. What happened, and what you took from it.',
        ],
        sources: [{ label: 'Placeholder source', href: 'https://example.com' }],
    },
    {
        slug: 'how-i-read-the-news',
        title: 'How I try to read the news',
        category: 'politics',
        date: '2026-10-21',
        summary: 'Placeholder. How I try to follow politics without just hearing what I already think.',
        draft: true,
        body: [
            'Placeholder. Why this matters to you.',
            { heading: 'What I read' },
            { list: ['Placeholder habit one', 'Placeholder habit two'] },
            { heading: 'What I’ve stopped doing' },
            'Placeholder. Something you used to do and why you dropped it.',
        ],
        sources: [{ label: 'Placeholder source', href: 'https://example.com' }],
    },
    {
        slug: 'status-and-why-we-chase-it',
        title: 'Status, and why we chase it',
        category: 'ideas',
        date: '2026-09-08',
        summary: 'Placeholder. Thinking out loud about ambition, comparison and what “enough” means.',
        draft: true,
        body: [
            'Placeholder. The idea you want to explore.',
            { quote: 'Placeholder. A quote that frames it.', by: 'Author' },
            'Placeholder. Where you’ve landed on it, for now.',
        ],
    },
    {
        slug: 'films-that-stayed-with-me',
        title: 'Films that stayed with me',
        category: 'culture',
        date: '2026-07-19',
        summary: 'Placeholder. The few films I keep thinking about long after watching them.',
        draft: true,
        body: [
            'Placeholder. What makes a film stay with you.',
            { list: ['Placeholder film one', 'Placeholder film two', 'Placeholder film three'] },
        ],
    },
    {
        slug: 'learning-in-public',
        title: 'Learning in public',
        category: 'tech',
        date: '2025-12-02',
        summary: 'Placeholder. Why I’m writing any of this down, and what I hope to get out of it.',
        draft: true,
        body: [
            'Placeholder. Why you started this journal.',
            'Placeholder. What readers can expect from it.',
        ],
    },
]

// Roughly 220 words a minute, counting every block's text.
const words = (block) => typeof block === 'string'
    ? block
    : [block.heading, block.quote, block.by, ...(block.list ?? [])].filter(Boolean).join(' ')
const readingMinutes = (body) => Math.max(1, Math.round(body.map(words).join(' ').split(/\s+/).length / 220))

export const posts = entries
    .map((entry) => ({ ...entry, minutes: readingMinutes(entry.body) }))
    .sort((a, b) => b.date.localeCompare(a.date))

export const categoryLabel = (key) => categories.find((category) => category.key === key)?.label ?? key
