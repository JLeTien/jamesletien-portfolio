'use client'

import { useState } from 'react'
import Image from 'next/image'
import { photos, colours } from '@/app/data/photos'

const categories = [
    { key: 'country', label: 'Country' },
    { key: 'trip', label: 'Trip' },
    { key: 'camera', label: 'Camera' },
    { key: 'colour', label: 'Colour' },
]

const views = [
    { key: 'grid', label: 'Grid' },
    { key: 'single', label: 'Single' },
]

// A category's options in the order they first appear, with how many photos each has.
const optionsFor = (key) => {
    const counts = new Map()
    photos.forEach((photo) => counts.set(photo[key], (counts.get(photo[key]) ?? 0) + 1))
    return [...counts].map(([value, count]) => ({ value, count }))
}

const swatch = (name) => colours.find((colour) => colour.name === name)?.hex ?? 'transparent'

const row = 'flex w-full items-center gap-2 py-1 text-left transition-colors hover:text-ink'

const PhotoGallery = () => {
    const [view, setView] = useState('grid')
    const [open, setOpen] = useState(null)      // category whose subfilters are showing
    const [filter, setFilter] = useState(null)  // { key, value }, or null for all photos

    const shown = filter ? photos.filter((photo) => photo[filter.key] === filter.value) : photos

    return (
        <div className='grid gap-x-[clamp(24px,3vw,48px)] gap-y-10 px-[clamp(16px,5.5vw,88px)] pb-24 min-[900px]:grid-cols-[200px_1fr]'>
            <aside className='text-[13px] leading-[1.4] min-[900px]:sticky min-[900px]:top-[84px] min-[900px]:self-start'>
                <p className='mb-2 text-muted'>View</p>
                <div role='group' aria-label='Layout' className='inline-flex rounded-full bg-step p-0.5'>
                    {views.map(({ key, label }) => (
                        <button key={key} type='button' aria-pressed={view === key} onClick={() => setView(key)}
                        className={`rounded-full px-3.5 py-1 transition-colors ${view === key ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
                            {label}
                        </button>
                    ))}
                </div>

                <p className='mt-8 mb-1 text-muted'>Filter</p>
                <ul className='text-muted'>
                    <li>
                        <button type='button' aria-pressed={!filter} onClick={() => { setFilter(null); setOpen(null) }}
                        className={`${row} ${!filter ? 'text-ink' : ''}`}>
                            All photos <span className='ml-auto'>{photos.length}</span>
                        </button>
                    </li>

                    {categories.map(({ key, label }) => {
                        const expanded = open === key
                        const chosen = filter?.key === key
                        return (
                            <li key={key}>
                                <button type='button' aria-expanded={expanded} onClick={() => setOpen(expanded ? null : key)}
                                className={`${row} ${chosen ? 'text-ink' : ''}`}>
                                    {label}
                                    {chosen && <span className='truncate text-muted'>· {filter.value}</span>}
                                    <span aria-hidden='true' className={`ml-auto transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}>›</span>
                                </button>

                                {/* subfilters slide open beneath their category */}
                                <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                                    <ul className='overflow-hidden border-l border-step pl-3' inert={!expanded}>
                                        {optionsFor(key).map(({ value, count }) => {
                                            const active = chosen && filter.value === value
                                            return (
                                                <li key={value}>
                                                    <button type='button' aria-pressed={active} onClick={() => setFilter(active ? null : { key, value })}
                                                    className={`${row} ${active ? 'text-ink' : ''}`}>
                                                        {key === 'colour' && <span aria-hidden='true' className='size-2.5 shrink-0 rounded-full' style={{ background: swatch(value) }}/>}
                                                        <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-4' : ''}>{value}</span>
                                                        <span className='ml-auto'>{count}</span>
                                                    </button>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </aside>

            <section aria-label='Photos'>
                <p aria-live='polite' className='mb-5 text-[13px] text-muted'>
                    {shown.length} {shown.length === 1 ? 'photo' : 'photos'}{filter && ` · ${filter.value}`}
                </p>

                {/* keyed so a new view or filter replays the arrival animation */}
                <ul key={`${view}-${filter?.key}-${filter?.value}`}
                className={view === 'grid' ? 'columns-2 gap-[clamp(10px,1.4vw,22px)] lg:columns-3' : 'mx-auto max-w-[720px]'}>
                    {shown.map((photo, i) => (
                        <li key={photo.title} className='mb-[clamp(28px,3vw,48px)] animate-tile-in break-inside-avoid' style={{ animationDelay: `${i * 45}ms` }}>
                            <figure>
                                {photo.src
                                    ? <Image src={photo.src} alt={photo.title} width={1600} height={Math.round(1600 * photo.ratio)} className='h-auto w-full rounded-sm'/>
                                    : <span role='img' aria-label={`Placeholder for ${photo.title}`} className='block w-full rounded-sm'
                                    style={{ aspectRatio: 1 / photo.ratio, background: `color-mix(in srgb, ${swatch(photo.colour)} 16%, var(--color-step))` }}/>}
                                <figcaption className='pt-3 text-[13px] leading-[1.4]'>
                                    <span className='block'>{photo.title}</span>
                                    <span className='block text-muted'>{photo.trip} · {photo.camera}</span>
                                </figcaption>
                            </figure>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    )
}

export default PhotoGallery
