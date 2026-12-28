'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { FoldHorizontal, LayoutGrid, LibraryBig, UnfoldHorizontal } from 'lucide-react'
import { useReveal, reveal } from './useReveal'
import { lift } from './lift'
import BookDetails, { Progress } from './BookDetails'
import Count from './Count'
import Stars from './Stars'
import { genres } from '../data/genres'

// The two layouts' icons are from Lucide (lucide.dev): a grid of covers, and books on a shelf.
const icon = { size: 20, strokeWidth: 1.75, 'aria-hidden': true }
const CoversIcon = () => <LayoutGrid {...icon}/>
const ShelfIcon = () => <LibraryBig {...icon}/>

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
const order = ['reading', 'read', 'tbr']  // what I'm reading now leads the page
const shelfOrder = ['read', 'reading', 'tbr']  // the shelf runs in time: what I've read, what I'm reading, what's next

// `read` is the year a book was finished (or just `true`); the newest years come first.
const finished = (book) => (typeof book.read === 'number' ? book.read : 0)

// Books I've read, in groups by the year I finished them, newest first; books with no year come last, as `year: null`.
const byYear = (books) => [...new Set(books.map((book) => (typeof book.read === 'number' ? book.read : null)))]
    .sort((a, b) => (b ?? 0) - (a ?? 0))
    .map((year) => ({ year, books: books.filter((book) => (typeof book.read === 'number' ? book.read : null) === year) }))

// The tallest book on the shelf stands this tall; every book with a real `size` is scaled to match it.
// Books without one stand this tall too, with widths from their cover's shape.
const shelfHeight = 360

// A faint edge round every cover, so white ones (Sapiens, Atomic Habits) don't melt into the page.
const edge = 'outline outline-1 -outline-offset-1 outline-black/[0.07]'

// Every cover sits in a box as tall as the tallest book, bottom aligned, so the books stand on one level.
// Under it: title and author, then my rating and my take in a line once I've read it, or how far through I am.
// Clicking a book opens its details. `year` prints "Finished …" on cards that aren't already grouped by year.
// `eager` loads the first row's covers straight away, for the covers at the top of the page.
const Covers = ({ books, year = false, eager = false, onOpen }) => {
    const tallest = Math.max(...books.map(({ width, height }) => height / width))
    const ref = useReveal()
    return (
    <ul ref={ref} className='grid grid-cols-2 items-start gap-x-[clamp(10px,1.4vw,22px)] gap-y-10 sm:grid-cols-4 lg:grid-cols-5'>
        {books.map((book, i) => {
            const { title, author, cover, width, height, progress, read, rating, take } = book
            return (
            <li key={i} className={reveal}>
                <button type='button' onClick={() => onOpen(book)} aria-haspopup='dialog'
                className='group block w-full cursor-pointer rounded-sm text-left outline-none key-name'>
                    <span className='flex items-end' style={{ aspectRatio: 1 / tallest }}>
                        {cover
                            ? <Image src={cover} alt='' width={width} height={height}
                            // two covers a row on phones, four on tablets, five on wide screens
                            sizes='(min-width: 1024px) 18vw, (min-width: 640px) 23vw, 46vw' loading={eager && i < 5 ? 'eager' : undefined}
                            className={`h-auto w-full rounded-sm ${edge} ${lift}`}/>
                            : <span className='block w-full rounded-sm bg-step' style={{ aspectRatio: width / height }}/>}
                    </span>

                    <span className='block pt-3.5 text-[13px] leading-[1.4]'>
                        <span className='block underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600'><span data-key>{title}</span></span>
                        <span className='block text-muted'>{author}</span>
                        {read && rating != null && <span className='mt-1.5 block text-ink'><Stars rating={rating}/></span>}
                        {read && take && <span className='mt-1.5 line-clamp-2 block text-muted'>“{take}”</span>}
                        {year && typeof read === 'number' && <span className='mt-1.5 block text-muted'>Finished {read}</span>}
                    </span>

                    {/* how far through, as a bar and the percentage beside it */}
                    {!read && progress != null && (
                        <span className='mt-2 flex items-center gap-2.5'>
                            <Progress progress={progress} className='flex-1'/>
                            <span aria-hidden='true' className='text-[12px] leading-none text-muted tabular-nums'>{Math.round(progress * 100)}%</span>
                        </span>
                    )}
                </button>
            </li>
            )
        })}
    </ul>
    )
}

// A book's [height, cover width, spine width] in pixels on the shelf; `mm` is pixels per mm, and `scale` shrinks it.
const measure = ({ width, height, thickness = 32, size }, mm, scale = 1) =>
    (size && mm ? size.map((v) => v * mm) : [shelfHeight, shelfHeight * width / height, thickness]).map((v) => Math.round(v * scale))

// On a spine, the author's full name if it fits in `room` pixels, else just the surname, as real spines often do
// ("de Botton", "Gottman" for the Gottmans), else nothing. Text is measured roughly: `letter` ems a character.
const letter = 0.54
const surname = (name) => {
    const words = name.trim().split(/\s+/)
    const particle = words.findIndex((word, i) => i > 0 && /^[a-z]/.test(word))  // de, van, von…
    return words.slice(particle > 0 ? particle : -1).join(' ')
}
const spineAuthor = (author, room) => {
    if (!author) return null
    const fits = (text) => text.length * 10 * letter <= room
    if (fits(author)) return author
    const short = [...new Set(author.split(/\s*(?:&|,|\band\b)\s*/).filter(Boolean).map(surname))].join(' & ')
    return fits(short) ? short : null
}

const turn = 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0'

// A book standing spine out. On hover or focus it swings round on its spine to face you,
// and its slot widens so the cover slides out from between its neighbours.
// `size` is the book's real [height, width, thickness] in mm and `mm` is pixels per mm on this shelf.
// Thin spines get a smaller title, and room for the author only once they're wide enough; the title wins when space is short.
// Clicking it (or Enter or Space once it's focused) opens its details.
// `open` turns it to face you for good (the expanded shelf), and `delay` staggers that turn along the shelf.
const ShelfBook = ({ book, mm, scale, open = false, delay, onOpen }) => {
    const { title, author, cover, width, height, spine, spineText, tbr, read } = book
    const [bookHeight, coverWidth, depth] = measure(book, mm, scale)
    const titleSize = Math.min(12, Math.floor(depth * 0.62))
    const byline = depth >= 20 && spineAuthor(author, bookHeight - 48 - 16 - title.length * titleSize * letter)
    return (
        <li tabIndex={0} role='button' aria-haspopup='dialog'
        aria-label={`${title} by ${author}${tbr ? ', to be read' : read ? `, read${typeof read === 'number' ? ` in ${read}` : ''}` : ''}`}
        onClick={() => onOpen(book)}
        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(book) } }}
        className={`group key-frame relative shrink-0 cursor-pointer outline-none [perspective:1400px] transition-[width,height] ${turn}
        ${open ? 'w-[var(--w)]' : 'w-[var(--d)] hover:w-[var(--w)] focus-visible:w-[var(--w)]'}`}
        style={{ '--w': `${coverWidth}px`, '--d': `${depth}px`, height: bookHeight, transitionDelay: delay }}>
            <div className={`absolute top-0 left-0 h-full w-[var(--w)] origin-left [transform-style:preserve-3d] transition-[transform,width] ${turn}
            ${open ? '[transform:translateX(0)_rotateY(0deg)]' : `[transform:translateX(calc(var(--d)/2))_rotateY(90deg)]
            group-hover:[transform:translateX(0)_rotateY(0deg)] group-focus-visible:[transform:translateX(0)_rotateY(0deg)]`}`}
            style={{ transitionDelay: delay }}>
                {cover
                    ? <Image src={cover} alt='' width={width} height={height} sizes={`${coverWidth}px`}
                    className='absolute inset-0 h-full w-full outline outline-1 -outline-offset-1 outline-black/[0.07] [backface-visibility:hidden] [transform:translateZ(calc(var(--d)/2))]'/>
                    : <span className='absolute inset-0 bg-step [backface-visibility:hidden] [transform:translateZ(calc(var(--d)/2))]'/>}

                <div aria-hidden='true'
                className='paperback absolute top-0 left-0 flex h-full w-[var(--d)] items-center justify-between overflow-hidden pt-6 pb-6 [writing-mode:vertical-rl] [backface-visibility:hidden] [transform:rotateY(-90deg)_translateZ(calc(var(--d)/2))]'
                style={{ backgroundColor: spine, color: spineText }}>
                    <span className='relative z-[1] max-h-full shrink-0 truncate leading-none font-medium tracking-[0.01em]' style={{ fontSize: titleSize }}>{title}</span>
                    {byline && <span className='relative z-[1] mt-4 min-h-0 truncate text-[10px] leading-none opacity-75'>{byline}</span>}
                </div>
            </div>
        </li>
    )
}

// Books stand upright, evenly spaced: `gap` pixels between each one (Tailwind's gap-1).
const gap = 4

// Expanded, every book faces you, covers side by side in one line. The books shrink so the whole line fits
// the shelf's width, but never below `smallest` of their size: past that (on a phone) the shelf scrolls sideways.
// While it opens or closes, the books turn one after another along the shelf; after that, hover reacts at once.
const smallest = 0.55
const stagger = 45  // ms between one book turning and the next

const Shelf = ({ books, expanded, turning, onOpen }) => {
    const tallest = Math.max(0, ...books.map((book) => book.size?.[0] ?? 0))
    const mm = tallest ? shelfHeight / tallest : 0
    const ref = useRef(null)
    const [room, setRoom] = useState(0)  // the shelf's width in pixels, once it's on screen
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width))
        observer.observe(ref.current)
        return () => observer.disconnect()
    }, [])
    const spacing = gap * Math.max(0, books.length - 1)
    const covers = books.reduce((sum, book) => sum + measure(book, mm)[1], 0)
    const scale = expanded && room && covers ? Math.min(1, Math.max(smallest, (room - spacing - books.length) / covers)) : 1  // a pixel spare per book, for rounding
    return (
        <ul ref={ref} className='flex items-end gap-1 overflow-x-auto border-b border-step pt-2 pb-px'>
            {books.map((book, i) => <ShelfBook key={i} book={book} mm={mm} scale={scale}
            open={expanded} delay={turning ? `${i * stagger}ms` : undefined} onOpen={onOpen}/>)}
        </ul>
    )
}

const Reading = ({ books: allBooks }) => {
    const [view, setView] = useState('covers')
    const [genre, setGenre] = useState(null)  // a key from `genres`, or null for every book
    const [open, setOpen] = useState(null)  // the book whose details are showing, or null
    const [expanded, setExpanded] = useState(false)  // whether the shelf shows every cover
    const [turning, setTurning] = useState(false)  // true while the books are turning, so they turn in turn
    const turned = useRef(null)
    const expand = () => {
        setExpanded(!expanded)
        setTurning(true)
        clearTimeout(turned.current)
        turned.current = setTimeout(() => setTurning(false), 700 + allBooks.length * stagger)
    }
    useEffect(() => () => clearTimeout(turned.current), [])
    const books = genre ? allBooks.filter((book) => book.genres?.includes(genre)) : allBooks
    const sections = order
        .map((key) => stages.find((stage) => stage.key === key))
        .map((stage) => ({ ...stage, books: books.filter((book) => stages.find((s) => s.has(book)) === stage) }))
        .map((section) => section.key === 'read' ? { ...section, books: [...section.books].sort((a, b) => finished(b) - finished(a)) } : section)
        .filter((section) => section.books.length > 0)
    return (
        <section aria-label='Books' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
            <div className='mb-10 flex flex-wrap items-center gap-x-5 gap-y-4 text-[13px] leading-[1.4] sm:gap-x-8'>
                {/* two line icons; a short blue bar, like the filters' underline, slides under the one showing */}
                <div role='group' aria-label='Layout' className='relative flex shrink-0 gap-1.5'>
                    {views.map(({ key, label, Icon }) => (
                        <button key={key} type='button' aria-pressed={view === key} aria-label={label} title={label} onClick={() => setView(key)}
                        className={`grid size-[34px] place-items-center rounded-sm transition-colors outline-none
                        ${view === key ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                            <Icon/>
                        </button>
                    ))}
                    <span aria-hidden='true'
                    className='absolute -bottom-1 left-[9px] h-0.5 w-4 rounded-full bg-blue-600 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
                    style={{ transform: `translateX(${views.findIndex((v) => v.key === view) * 40}px)` }}/>
                </div>

                {/* on phones the genres are one row beside the layout icons, scrolling sideways and fading out at the right edge */}
                <div role='group' aria-label='Genre' className='flex gap-x-[clamp(18px,2vw,28px)] gap-y-2 pointer-coarse:gap-y-3 text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]
                max-sm:min-w-0 max-sm:flex-1 max-sm:basis-0 max-sm:overflow-x-auto max-sm:py-1.5 max-sm:pr-8 max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)] max-sm:[scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden'>
                    {[{ key: null, label: 'All' }, ...genres].map(({ key, label }) => {
                        const active = genre === key
                        const count = key ? allBooks.filter((book) => book.genres?.includes(key)).length : allBooks.length
                        return (
                            <button key={label} type='button' aria-pressed={active} onClick={() => setGenre(key)}
                            aria-label={`${label}, ${count} ${count === 1 ? 'book' : 'books'}`}
                            className={`tap flex shrink-0 items-start whitespace-nowrap transition-colors hover:text-ink ${active ? 'text-ink' : 'text-muted'}`}>
                                <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-[5px]' : ''}>{label}</span>
                                <Count n={count}/>
                            </button>
                        )
                    })}
                </div>

                {/* on the shelf only: turn every book to face out, all in one line; on phones it has a line to itself */}
                {view === 'shelf' && <span aria-hidden='true' className='basis-full sm:hidden'/>}
                {view === 'shelf' && (
                    <button type='button' aria-pressed={expanded} onClick={expand}
                    className='ml-auto flex items-center gap-2 rounded-sm text-muted transition-colors outline-none hover:text-ink max-sm:-mt-1'>
                        {expanded ? <FoldHorizontal {...icon} size={18}/> : <UnfoldHorizontal {...icon} size={18}/>}
                        {expanded ? 'Collapse' : 'Expand'}
                    </button>
                )}
            </div>

            {/* covers are split into sections; the shelf keeps every book on one shelf */}
            {view === 'covers'
                ? <div className='grid gap-20'>
                    {sections.map(({ key, label, books }, s) => (
                        <section key={key} aria-labelledby={`books-${key}`}>
                            {/* headed like the Films page's lists, the count up by the label */}
                            <h2 id={`books-${key}`} className='mb-6 flex items-start text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]'>
                                {label}<Count n={books.length}/>
                            </h2>
                            {/* books I've read are grouped by the year I finished them; the covers are keyed by genre
                                so a new filter replays the reveal for the covers it shows */}
                            {key === 'read'
                                ? <div className='grid gap-12'>
                                    {byYear(books).map(({ year, books }, y) => (
                                        <div key={year ?? 'earlier'} role='group' aria-label={year ? `Finished in ${year}` : 'Finished earlier'}>
                                            <h3 aria-hidden='true' className='mb-4 text-[13px] leading-[1.4] text-muted tabular-nums'>{year ?? 'Earlier'}</h3>
                                            <Covers key={genre ?? 'all'} books={books} eager={s === 0 && y === 0} onOpen={setOpen}/>
                                        </div>
                                    ))}
                                </div>
                                : <Covers key={genre ?? 'all'} books={books} eager={s === 0} onOpen={setOpen}/>}
                        </section>
                    ))}
                </div>
                : <Shelf books={shelfOrder.map((key) => sections.find((section) => section.key === key)).filter(Boolean).flatMap((section) => section.key === 'read'
                    // on the shelf, books read longest ago stand on the left and the latest on the right
                    ? books.filter((book) => section.books.includes(book)).sort((x, y) => finished(x) - finished(y))
                    : section.books)} expanded={expanded} turning={turning} onOpen={setOpen}/>}

            <BookDetails book={open} genres={genres} onClose={() => setOpen(null)}/>
        </section>
    )
}

export default Reading
