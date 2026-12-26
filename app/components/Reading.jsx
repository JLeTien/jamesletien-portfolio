'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useReveal, reveal } from './useReveal'
import BookDetails, { Progress } from './BookDetails'
import { genres } from '../data/genres'

// Line icons for the two layouts: a grid of covers, and spines standing on a shelf.
const CoversIcon = () => (
    <svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true'>
        <rect x='2.75' y='2.75' width='5.5' height='7' rx='1'/><rect x='11.75' y='2.75' width='5.5' height='7' rx='1'/>
        <rect x='2.75' y='12.5' width='5.5' height='4.75' rx='1'/><rect x='11.75' y='12.5' width='5.5' height='4.75' rx='1'/>
    </svg>
)
const ShelfIcon = () => (
    <svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true'>
        <rect x='2.75' y='3.75' width='3' height='13.5' rx='0.75'/><rect x='7.5' y='6' width='3.5' height='11.25' rx='0.75'/>
        <rect x='12.75' y='4.5' width='2.5' height='12.75' rx='0.75'/><path d='M1.5 17.25h17'/>
    </svg>
)

const views = [
    { key: 'covers', label: 'Covers', Icon: CoversIcon },
    { key: 'shelf', label: 'Shelf', Icon: ShelfIcon },
]


// The page is split into these, in this order; each book belongs to the first whose test it passes.
const stages = [
    { key: 'read', label: 'Read', has: (book) => book.read },
    { key: 'tbr', label: 'To be read', has: (book) => book.tbr },
    { key: 'reading', label: 'Currently reading', has: () => true },
]
const order = ['read', 'reading', 'tbr']

// `read` is the year a book was finished (or just `true`); the newest years come first.
const finished = (book) => (typeof book.read === 'number' ? book.read : 0)

// The tallest book on the shelf stands this tall; every book with a real `size` is scaled to match it.
// Books without one stand this tall too, with widths from their cover's shape.
const shelfHeight = 360

// Every cover sits in a box as tall as the tallest book, bottom aligned, so the books stand on one level.
// Clicking a book opens its details.
const Covers = ({ books, onOpen }) => {
    const tallest = Math.max(...books.map(({ width, height }) => height / width))
    const ref = useReveal()
    return (
    <ul ref={ref} className='grid grid-cols-2 items-start gap-x-[clamp(10px,1.4vw,22px)] gap-y-10 sm:grid-cols-5 lg:grid-cols-7'>
        {books.map((book, i) => {
            const { title, author, cover, width, height, progress, read } = book
            return (
            <li key={i} className={reveal}>
                <button type='button' onClick={() => onOpen(book)} aria-haspopup='dialog'
                className='group block w-full cursor-pointer rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-4 focus-visible:ring-offset-ground'>
                    <span className='flex items-end' style={{ aspectRatio: 1 / tallest }}>
                        {cover
                            ? <Image src={cover} alt='' width={width} height={height}
                            className='h-auto w-full rounded-sm transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:shadow-[0_12px_24px_rgb(0_0_0/0.14)] motion-reduce:transition-none'/>
                            : <span className='block w-full rounded-sm bg-step' style={{ aspectRatio: width / height }}/>}
                    </span>

                    <span className='block pt-3.5 text-[13px] leading-[1.4]'>
                        <span className='block underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600'>{title}</span>
                        <span className='block text-muted'>{author}</span>
                        {typeof read === 'number' && <span className='mt-1.5 block text-muted'>Finished {read}</span>}
                    </span>

                    <Progress progress={progress}/>
                </button>
            </li>
            )
        })}
    </ul>
    )
}

// A book's [height, cover width, spine width] in pixels on the shelf; `mm` is pixels per mm.
const measure = ({ width, height, thickness = 32, size }, mm) =>
    (size && mm ? size.map((v) => v * mm) : [shelfHeight, shelfHeight * width / height, thickness]).map(Math.round)

const turn = 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0'

// A book standing spine out. On hover or focus it swings round on its spine to face you,
// and its slot widens so the cover slides out from between its neighbours.
// `size` is the book's real [height, width, thickness] in mm and `mm` is pixels per mm on this shelf.
// Thin spines get a smaller title, and room for the author only once they're wide enough; the title wins when space is short.
// Clicking it (or Enter or Space once it's focused) opens its details. `gap` is the space before it.
const ShelfBook = ({ book, mm, gap = 0, onOpen }) => {
    const { title, author, cover, width, height, spine, spineText, tbr, read } = book
    const [bookHeight, coverWidth, depth] = measure(book, mm)
    const titleSize = Math.min(12, Math.floor(depth * 0.62))
    return (
        <li tabIndex={0} role='button' aria-haspopup='dialog'
        aria-label={`${title} by ${author}${tbr ? ', to be read' : read ? `, read${typeof read === 'number' ? ` in ${read}` : ''}` : ''}`}
        onClick={() => onOpen(book)}
        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(book) } }}
        className={`group relative shrink-0 cursor-pointer outline-none [perspective:1400px] transition-[width] ${turn}
        w-[var(--d)] hover:w-[var(--w)] focus-visible:w-[var(--w)]`}
        style={{ '--w': `${coverWidth}px`, '--d': `${depth}px`, height: bookHeight, marginLeft: gap }}>
            <div className={`absolute top-0 left-0 h-full w-[var(--w)] origin-left [transform-style:preserve-3d] transition-transform ${turn}
            [transform:translateX(calc(var(--d)/2))_rotateY(90deg)]
            group-hover:[transform:translateX(0)_rotateY(0deg)] group-focus-visible:[transform:translateX(0)_rotateY(0deg)]`}>
                {cover
                    ? <Image src={cover} alt='' width={width} height={height} sizes={`${coverWidth}px`}
                    className='absolute inset-0 h-full w-full [backface-visibility:hidden] [transform:translateZ(calc(var(--d)/2))]'/>
                    : <span className='absolute inset-0 bg-step [backface-visibility:hidden] [transform:translateZ(calc(var(--d)/2))]'/>}

                <div aria-hidden='true'
                className='paperback absolute top-0 left-0 flex h-full w-[var(--d)] items-center justify-between overflow-hidden pt-6 pb-6 [writing-mode:vertical-rl] [backface-visibility:hidden] [transform:rotateY(-90deg)_translateZ(calc(var(--d)/2))]'
                style={{ backgroundColor: spine, color: spineText }}>
                    <span className='relative z-[1] max-h-full shrink-0 truncate leading-none font-medium tracking-[0.01em]' style={{ fontSize: titleSize }}>{title}</span>
                    {depth >= 20 && <span className='relative z-[1] mt-4 min-h-0 truncate text-[10px] leading-none opacity-75'>{author}</span>}
                </div>
            </div>
        </li>
    )
}

// Books stand upright but aren't lined up perfectly: the gaps between them vary, repeating along the shelf.
const gaps = [0, 3, 1, 6, 2, 1, 11, 2, 4, 1, 8, 3]

const Shelf = ({ books, onOpen }) => {
    const tallest = Math.max(0, ...books.map((book) => book.size?.[0] ?? 0))
    const mm = tallest ? shelfHeight / tallest : 0
    return (
        <ul className='flex items-end overflow-x-auto border-b border-step pt-2 pb-px'>
            {books.map((book, i) => <ShelfBook key={i} book={book} mm={mm} gap={i ? gaps[i % gaps.length] : 0} onOpen={onOpen}/>)}
        </ul>
    )
}

const Reading = ({ books: allBooks }) => {
    const [view, setView] = useState('covers')
    const [genre, setGenre] = useState(null)  // a key from `genres`, or null for every book
    const [open, setOpen] = useState(null)  // the book whose details are showing, or null
    const books = genre ? allBooks.filter((book) => book.genres?.includes(genre)) : allBooks
    const sections = order
        .map((key) => stages.find((stage) => stage.key === key))
        .map((stage) => ({ ...stage, books: books.filter((book) => stages.find((s) => s.has(book)) === stage) }))
        .map((section) => section.key === 'read' ? { ...section, books: [...section.books].sort((a, b) => finished(b) - finished(a)) } : section)
        .filter((section) => section.books.length > 0)
    return (
        <section aria-label='Books' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
            <div className='mb-8 flex flex-wrap items-center gap-x-8 gap-y-4 text-[13px] leading-[1.4]'>
                {/* two line icons; a short blue bar, like the filters' underline, slides under the one showing */}
                <div role='group' aria-label='Layout' className='relative flex gap-1.5'>
                    {views.map(({ key, label, Icon }) => (
                        <button key={key} type='button' aria-pressed={view === key} aria-label={label} title={label} onClick={() => setView(key)}
                        className={`grid size-[34px] place-items-center rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600
                        ${view === key ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                            <Icon/>
                        </button>
                    ))}
                    <span aria-hidden='true'
                    className='absolute -bottom-1 left-[9px] h-0.5 w-4 rounded-full bg-blue-600 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
                    style={{ transform: `translateX(${views.findIndex((v) => v.key === view) * 40}px)` }}/>
                </div>

                <div role='group' aria-label='Genre' className='flex flex-wrap gap-x-[clamp(18px,2vw,28px)] gap-y-2 text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]'>
                    {[{ key: null, label: 'All' }, ...genres].map(({ key, label }) => {
                        const active = genre === key
                        const count = key ? allBooks.filter((book) => book.genres?.includes(key)).length : allBooks.length
                        return (
                            <button key={label} type='button' aria-pressed={active} onClick={() => setGenre(key)}
                            aria-label={`${label}, ${count} ${count === 1 ? 'book' : 'books'}`}
                            className={`flex items-start transition-colors hover:text-ink ${active ? 'text-ink' : 'text-muted'}`}>
                                <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-[5px]' : ''}>{label}</span>
                                {/* the count sits up by the label's top, like a footnote number */}
                                <sup className='top-0 ml-[0.2em] text-[0.55em] leading-none font-medium tracking-normal text-muted tabular-nums'>{count}</sup>
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* covers are split into sections; the shelf keeps every book on one shelf */}
            {view === 'covers'
                ? <div className='grid gap-16'>
                    {sections.map(({ key, label, books }) => (
                        <section key={key} aria-labelledby={`books-${key}`}>
                            <h2 id={`books-${key}`} className='mb-5 flex items-baseline gap-2 text-[13px] leading-[1.4] font-medium'>
                                {label} <span className='font-normal text-muted'>{books.length}</span>
                            </h2>
                            {/* keyed by genre so a new filter replays the reveal for the covers it shows */}
                            <Covers key={genre ?? 'all'} books={books} onOpen={setOpen}/>
                        </section>
                    ))}
                </div>
                : <Shelf books={sections.flatMap((section) => section.key === 'read'
                    // on the shelf, books read longest ago stand on the left and the latest on the right
                    ? books.filter((book) => section.books.includes(book)).sort((x, y) => finished(x) - finished(y))
                    : section.books)} onOpen={setOpen}/>}

            <BookDetails book={open} genres={genres} onClose={() => setOpen(null)}/>
        </section>
    )
}

export default Reading
