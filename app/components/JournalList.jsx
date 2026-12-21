'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useReveal, reveal } from './useReveal'
import { categories, categoryLabel } from '../data/journal'
import { day } from '../data/dates'

// Entries are notes taped up by hand: each is tilted a little, sized and placed a little differently,
// and pinned with tape in its category's colour. These lists repeat down the page, so no two neighbours match.
const tilts = [-1.4, 0.9, -0.5, 1.6, -1, 0.4, 1.2, -1.7, 0.7]
const widths = [1, 0.9, 0.96, 0.88, 0.93, 0.98, 0.9]
const aligns = ['left', 'right', 'center', 'right', 'left', 'center']
// tape across the top, or over a corner
const tapes = [
    'top-[-12px] left-1/2 -translate-x-1/2 rotate-[-3deg]',
    'top-[-8px] left-[-18px] rotate-[-38deg]',
    'top-[-12px] left-[38%] rotate-[4deg]',
    'top-[-8px] right-[-18px] rotate-[36deg]',
]
// some notes are on Hobonichi grid paper (every fourth, so they land in different columns)
const grid = '[background-image:linear-gradient(rgb(0_0_0/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(0_0_0/0.05)_1px,transparent_1px)] [background-size:14px_14px]'

// Columns of different widths, each starting a little lower than the last, like the home page's wall.
const wide = [{ grow: 5, offset: 0 }, { grow: 4, offset: 64 }, { grow: 4, offset: 28 }]

// A rough height for a note, in pixels at desktop width, to balance the columns before anything is measured.
const estimate = (post) => 120 + post.title.length * 0.9 + post.summary.length * 0.5

const tapeColour = (key) => categories.find((category) => category.key === key)?.tape ?? 'rgb(0 0 0 / 0.12)'

const Draft = ({ draft }) => draft
    ? <span className='ml-2 inline-block rounded-full bg-step px-2 py-0.5 align-middle text-[11px] leading-none font-normal tracking-normal text-muted'>TBC</span>
    : null

// The title, with the TBC tag held to its last word so the tag never wraps onto a line of its own.
const Title = ({ title, draft }) => {
    const split = title.lastIndexOf(' ')
    const head = title.slice(0, split + 1)
    const last = title.slice(split + 1)
    const underline = 'underline decoration-transparent decoration-2 underline-offset-[5px] transition-[text-decoration-color] group-hover:decoration-blue-600'
    return <>
        <span className={underline}>{head}</span>
        <span className='whitespace-nowrap'><span className={underline}>{last}</span><Draft draft={draft}/></span>
    </>
}

// One entry as a note. The latest gets a stamp and a bigger title; on desktop it's the wide feature note
// across the top, its title on the left and its summary on the right.
const Note = ({ post, index, latest, feature }) => {
    const align = { left: 'mr-auto', right: 'ml-auto' }[aligns[index % aligns.length]] ?? 'mx-auto'
    return (
        <li className={`${reveal} ${align}`} style={{ width: `${(latest ? 1 : widths[index % widths.length]) * 100}%` }}>
            <Link href={`/journal/${post.slug}`}
            className={`group relative block rounded-[2px] bg-white px-[clamp(20px,2vw,30px)] pt-7 pb-6 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_14px_30px_-18px_rgb(0_0_0/0.28)]
            [rotate:var(--tilt)] transition-[rotate,translate,box-shadow] duration-300 ease-out hover:[rotate:0deg] hover:-translate-y-1 hover:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_22px_40px_-20px_rgb(0_0_0/0.35)]
            focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none ${index % 4 === 2 ? grid : ''}
            ${feature ? 'grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-end gap-x-[clamp(40px,5vw,96px)] px-[clamp(28px,3vw,48px)] pt-9 pb-8' : ''}`}
            style={{ '--tilt': `${feature ? -0.6 : tilts[index % tilts.length]}deg` }}>
                <span aria-hidden='true' className={`absolute h-6 w-[72px] ${tapes[index % tapes.length]}`} style={{ background: tapeColour(post.category) }}/>

                <div>
                <p className='flex flex-wrap items-baseline gap-x-2.5 text-[12px] leading-[1.4] text-muted'>
                    <span className='font-medium tracking-[0.04em] text-ink uppercase'>{categoryLabel(post.category)}</span>
                    <time dateTime={post.date}>{day(post.date)}</time>
                    {latest && <span className={`${feature ? 'ml-1.5' : 'ml-auto'} rotate-[-4deg] rounded-[3px] border border-blue-600 px-1.5 text-[11px] font-medium tracking-[0.06em] text-blue-600 uppercase`}>Latest</span>}
                </p>

                <h2 className={`mt-3 font-medium text-balance ${latest
                    ? 'text-[clamp(1.75rem,1.2rem+1.6vw,2.6rem)] leading-[1.06] tracking-[-0.03em]'
                    : 'text-[clamp(1.2rem,1.05rem+0.5vw,1.5rem)] leading-[1.2] tracking-[-0.02em]'}`}>
                    <Title title={post.title} draft={post.draft}/>
                </h2>
                </div>

                <div>
                    <p className={`text-muted ${feature ? '' : 'mt-3'} ${latest ? 'text-[15px] leading-[1.6]' : 'text-[13px] leading-[1.5]'}`}>{post.summary}</p>
                    <p className='mt-4 text-[12px] leading-[1.4] text-muted'>{post.minutes} min read →</p>
                </div>
            </Link>
        </li>
    )
}

const Column = ({ notes, feature, className = '', style }) => {
    const ref = useReveal()
    return (
        <ul ref={ref} className={`flex min-w-0 flex-col gap-[clamp(48px,5vw,84px)] ${className}`} style={style}>
            {notes.map(({ post, index }) => <Note key={post.slug} post={post} index={index} latest={index === 0} feature={feature}/>)}
        </ul>
    )
}

const JournalList = ({ posts: allPosts }) => {
    const [category, setCategory] = useState(null)  // a key from `categories`, or null for every entry
    const posts = category ? allPosts.filter((post) => post.category === category) : allPosts
    const notes = posts.map((post, index) => ({ post, index }))
    // On desktop the newest note runs across the top; after the first row, each of the rest goes to
    // whichever column is shortest so far, so the columns end at about the same height.
    const [first, ...rest] = notes
    const columns = wide.map(() => [])
    const heights = wide.map(({ offset }) => offset)
    for (const [n, note] of rest.entries()) {
        // the first row fills left to right, so two or three notes never leave a gap in the middle
        const shortest = n < wide.length ? n : heights.indexOf(Math.min(...heights))
        columns[shortest].push(note)
        heights[shortest] += estimate(note.post) + 72
    }
    const filters = [{ key: null, label: 'All' }, ...categories]
        .map((filter) => ({ ...filter, count: filter.key ? allPosts.filter((post) => post.category === filter.key).length : allPosts.length }))
        .filter((filter) => filter.count > 0)
    return (
        <section aria-label='Entries' className='overflow-x-clip px-[clamp(16px,5.5vw,88px)] pb-28'>
            <div role='group' aria-label='Category' className='mb-14 flex flex-wrap gap-x-5 gap-y-2 text-[13px] leading-[1.4]'>
                {filters.map(({ key, label, count }) => {
                    const active = category === key
                    return (
                        <button key={label} type='button' aria-pressed={active} onClick={() => setCategory(key)}
                        className={`flex items-baseline gap-1.5 transition-colors hover:text-ink ${active ? 'text-ink' : 'text-muted'}`}>
                            {key && <span aria-hidden='true' className='inline-block h-2.5 w-3.5 rotate-[-6deg] self-center' style={{ background: tapeColour(key) }}/>}
                            <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-4' : ''}>{label}</span>
                            <span className='text-muted'>{count}</span>
                        </button>
                    )
                })}
            </div>

            {posts.length === 0 && <p className='text-[13px] leading-[1.4] text-muted'>Nothing written yet.</p>}

            {/* keyed by category so a new filter replays the reveal for the notes it shows */}
            <div key={category ?? 'all'}>
                <div className='hidden min-[900px]:block'>
                    {first && <Column notes={[first]} feature/>}
                    <div className='mt-[clamp(64px,6vw,104px)] flex items-start gap-[clamp(32px,4.5vw,76px)]'>
                        {columns.map((column, i) => (
                            <Column key={i} notes={column} style={{ flex: `${wide[i].grow} 1 0`, marginTop: wide[i].offset }}/>
                        ))}
                    </div>
                </div>
                {/* phones get one column, the notes still swinging left and right */}
                <Column notes={notes} className='min-[900px]:hidden'/>
            </div>
        </section>
    )
}

export default JournalList
