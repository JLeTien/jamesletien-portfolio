'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useReveal, reveal } from './useReveal'
import { categories, categoryLabel } from '../data/journal'
import { day } from '../data/dates'

const Draft = ({ draft }) => draft
    ? <span className='ml-2 inline-block rounded-full bg-step px-2 py-0.5 align-middle text-[11px] leading-none font-normal tracking-normal text-muted'>Placeholder</span>
    : null

// Category, date and reading time, in one quiet line.
const Meta = ({ category, date, minutes, className = '' }) => (
    <p className={`flex flex-wrap gap-x-2.5 text-[13px] leading-[1.4] text-muted ${className}`}>
        <span className='text-ink'>{categoryLabel(category)}</span>
        <time dateTime={date}>{day(date)}</time>
        <span>{minutes} min read</span>
    </p>
)

// The newest entry (in the chosen category), large, with its summary.
const Latest = ({ post }) => (
    <Link href={`/journal/${post.slug}`} className='group block border-b border-step pb-12'>
        <p className='mb-4 text-[13px] leading-[1.4] text-muted'>Latest</p>
        <h2 className='max-w-[22ch] text-[clamp(1.75rem,1.2rem+1.8vw,2.75rem)] leading-[1.08] font-medium tracking-[-0.03em]'>
            <span className='underline decoration-transparent decoration-2 underline-offset-[6px] transition-[text-decoration-color] group-hover:decoration-blue-600'>{post.title}</span>
            <Draft draft={post.draft}/>
        </h2>
        <p className='mt-4 max-w-[38rem] text-[15px] leading-[1.6] text-muted'>{post.summary}</p>
        <Meta {...post} className='mt-5'/>
    </Link>
)

// One row per entry: the date on the left on wide screens, then the title and summary, then the category.
const Row = ({ post }) => (
    <li className={reveal}>
        <Link href={`/journal/${post.slug}`}
        className='group grid gap-x-[clamp(16px,2.5vw,40px)] gap-y-2 border-b border-step py-6 min-[900px]:grid-cols-[9rem_minmax(0,1fr)_10rem]'>
            <time dateTime={post.date} className='hidden pt-1 text-[13px] leading-[1.4] text-muted min-[900px]:block'>{day(post.date)}</time>
            <div className='min-w-0'>
                <h3 className='text-[clamp(1.125rem,1rem+0.4vw,1.375rem)] leading-[1.25] font-medium tracking-[-0.015em]'>
                    <span className='underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600'>{post.title}</span>
                    <Draft draft={post.draft}/>
                </h3>
                <p className='mt-1.5 max-w-[38rem] text-[13px] leading-[1.5] text-muted'>{post.summary}</p>
            </div>
            {/* on phones the date joins the category and reading time below the summary */}
            <Meta {...post} className='min-[900px]:hidden'/>
            <p className='hidden pt-1 text-right text-[13px] leading-[1.4] min-[900px]:block'>
                {categoryLabel(post.category)} <span className='block text-muted'>{post.minutes} min read</span>
            </p>
        </Link>
    </li>
)

const Year = ({ year, posts }) => {
    const ref = useReveal()
    return (
        <section aria-labelledby={`journal-${year}`}>
            <h2 id={`journal-${year}`} className='flex items-baseline gap-2 border-b border-step pb-3 text-[13px] leading-[1.4] font-medium'>
                {year} <span className='font-normal text-muted'>{posts.length}</span>
            </h2>
            <ul ref={ref}>{posts.map((post) => <Row key={post.slug} post={post}/>)}</ul>
        </section>
    )
}

const JournalList = ({ posts: allPosts }) => {
    const [category, setCategory] = useState(null)  // a key from `categories`, or null for every entry
    const posts = category ? allPosts.filter((post) => post.category === category) : allPosts
    const [latest, ...rest] = posts
    const years = [...new Set(rest.map((post) => post.date.slice(0, 4)))]
        .map((year) => ({ year, posts: rest.filter((post) => post.date.startsWith(year)) }))
    const filters = [{ key: null, label: 'All' }, ...categories]
        .map((filter) => ({ ...filter, count: filter.key ? allPosts.filter((post) => post.category === filter.key).length : allPosts.length }))
        .filter((filter) => filter.count > 0)
    return (
        <section aria-label='Entries' className='px-[clamp(16px,5.5vw,88px)] pb-24'>
            <div role='group' aria-label='Category' className='mb-12 flex flex-wrap gap-x-5 gap-y-2 text-[13px] leading-[1.4]'>
                {filters.map(({ key, label, count }) => {
                    const active = category === key
                    return (
                        <button key={label} type='button' aria-pressed={active} onClick={() => setCategory(key)}
                        className={`flex items-baseline gap-1.5 transition-colors hover:text-ink ${active ? 'text-ink' : 'text-muted'}`}>
                            <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-4' : ''}>{label}</span>
                            <span className='text-muted'>{count}</span>
                        </button>
                    )
                })}
            </div>

            {latest
                ? <Latest post={latest}/>
                : <p className='text-[13px] leading-[1.4] text-muted'>Nothing written yet.</p>}

            {/* keyed by category so a new filter replays the reveal for the rows it shows */}
            <div key={category ?? 'all'} className='mt-14 grid gap-14'>
                {years.map(({ year, posts }) => <Year key={year} year={year} posts={posts}/>)}
            </div>
        </section>
    )
}

export default JournalList
