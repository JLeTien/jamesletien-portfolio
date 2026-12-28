'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useReveal, reveal } from './useReveal'
import { categories, categoryLabel } from '../data/journal'
import { day } from '../data/dates'

// Entries are notes taped up by hand: each is tilted a little, sized and placed a little differently,
// and pinned with tape in its category's colour. These lists repeat down the page, so no two neighbours match.
const tilts = [-1.4, 0.9, -0.5, 1.6, -1, 0.4, 1.2, -1.7, 0.7]
const widths = [1, 0.84, 0.92, 0.78, 0.9, 0.96, 0.82]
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

// Columns of different widths, each starting lower than the last, like the home page's wall.
const wide = [{ grow: 5, offset: 0 }, { grow: 4, offset: 110 }, { grow: 4, offset: 44 }]

const tapeColour = (key) => categories.find((category) => category.key === key)?.tape ?? 'rgb(0 0 0 / 0.12)'

const Draft = ({ draft }) => draft
    ? <span className='ml-2 inline-block rounded-full bg-step px-2 py-0.5 align-middle text-[11px] leading-none font-normal tracking-normal text-muted'>TBC</span>
    : null

// One entry as a note. The latest gets a stamp and a bigger title.
// A `locked` note is just the note, with nothing to click, while the journal is a work in progress.
const Note = ({ post, index, latest, locked }) => {
    const align = { left: 'mr-auto', right: 'ml-auto' }[aligns[index % aligns.length]] ?? 'mx-auto'
    const Card = locked ? 'div' : Link
    return (
        <li className={`${reveal} ${align}`} style={{ width: `${(latest ? 1 : widths[index % widths.length]) * 100}%` }}>
            <Card {...(!locked && { href: `/journal/${post.slug}` })}
            className={`relative block rounded-[2px] bg-white px-[clamp(20px,2vw,30px)] pt-7 pb-6 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_14px_30px_-18px_rgb(0_0_0/0.28)]
            [rotate:var(--tilt)] ${locked ? 'select-none' : `group transition-[rotate,translate,box-shadow] duration-300 ease-out hover:[rotate:0deg] hover:-translate-y-1 hover:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_22px_40px_-20px_rgb(0_0_0/0.35)]
            focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none`} ${index % 4 === 2 ? grid : ''}`}
            style={{ '--tilt': `${tilts[index % tilts.length]}deg` }}>
                <span aria-hidden='true' className={`absolute h-6 w-[72px] ${tapes[index % tapes.length]}`} style={{ background: tapeColour(post.category) }}/>

                <p className='flex flex-wrap items-baseline gap-x-2.5 text-[12px] leading-[1.4] text-muted'>
                    <span className='font-medium tracking-[0.04em] text-ink uppercase'>{categoryLabel(post.category)}</span>
                    <time dateTime={post.date}>{day(post.date)}</time>
                    {latest && <span className='ml-auto rotate-[-4deg] rounded-[3px] border border-blue-600 px-1.5 text-[11px] font-medium tracking-[0.06em] text-blue-600 uppercase'>Latest</span>}
                </p>

                <h2 className={`mt-3 font-medium ${latest
                    ? 'text-[clamp(1.75rem,1.2rem+1.6vw,2.6rem)] leading-[1.06] tracking-[-0.03em]'
                    : 'text-[clamp(1.2rem,1.05rem+0.5vw,1.5rem)] leading-[1.2] tracking-[-0.02em]'}`}>
                    <span className='underline decoration-transparent decoration-2 underline-offset-[5px] transition-[text-decoration-color] group-hover:decoration-blue-600'>{post.title}</span>
                    <Draft draft={post.draft}/>
                </h2>

                <p className={`mt-3 text-muted ${latest ? 'text-[15px] leading-[1.6]' : 'text-[13px] leading-[1.5]'}`}>{post.summary}</p>
                <p className='mt-4 text-[12px] leading-[1.4] text-muted'>{post.minutes} min read{locked ? '' : ' →'}</p>
            </Card>
        </li>
    )
}

const Column = ({ notes, locked, className = '', style }) => {
    const ref = useReveal()
    return (
        <ul ref={ref} className={`flex min-w-0 flex-col gap-[clamp(40px,4.5vw,72px)] ${className}`} style={style}>
            {notes.map(({ post, index }) => <Note key={post.slug} post={post} index={index} latest={index === 0} locked={locked}/>)}
        </ul>
    )
}

const JournalList = ({ posts: allPosts, locked = false }) => {
    const [category, setCategory] = useState(null)  // a key from `categories`, or null for every entry
    const posts = category ? allPosts.filter((post) => post.category === category) : allPosts
    const notes = posts.map((post, index) => ({ post, index }))
    // dealt across the columns left to right, so the newest entries sit along the top
    const columns = wide.map((_, i) => notes.filter(({ index }) => index % wide.length === i))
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

            {posts.length === 0 && <p className='text-center text-[13px] leading-[1.4] text-muted'>Nothing written yet.</p>}

            {/* keyed by category so a new filter replays the reveal for the notes it shows */}
            <div key={category ?? 'all'}>
                <div className='hidden items-start gap-[clamp(28px,4vw,68px)] min-[900px]:flex'>
                    {columns.map((column, i) => (
                        <Column key={i} notes={column} locked={locked} style={{ flex: `${wide[i].grow} 1 0`, marginTop: wide[i].offset }}/>
                    ))}
                </div>
                {/* phones get one column, the notes still swinging left and right */}
                <Column notes={notes} locked={locked} className='min-[900px]:hidden'/>
            </div>
        </section>
    )
}

export default JournalList
