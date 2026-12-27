'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronDown, LayoutGrid, RectangleVertical } from 'lucide-react'
import { colours } from '@/app/data/photos'

const categories = [
    { key: 'country', label: 'Country' },
    { key: 'trip', label: 'Trip' },
    { key: 'camera', label: 'Camera' },
    { key: 'colour', label: 'Colour' },
]

// The two layouts' icons are from Lucide (lucide.dev), like the Films and Reading pages': a grid, and one photo at a time.
const icon = { size: 20, strokeWidth: 1.75, 'aria-hidden': true }
const views = [
    { key: 'grid', label: 'Grid', Icon: () => <LayoutGrid {...icon}/> },
    { key: 'single', label: 'Single', Icon: () => <RectangleVertical {...icon}/> },
]

// A category's options in the order they first appear, with how many photos each has.
const optionsFor = (photos, key) => {
    const counts = new Map()
    photos.forEach((photo) => counts.set(photo[key], (counts.get(photo[key]) ?? 0) + 1))
    return [...counts].map(([value, count]) => ({ value, count }))
}

const swatch = (name) => colours.find((colour) => colour.name === name)?.hex ?? 'transparent'

// The count sits up by the label's top, like a footnote number.
const Count = ({ n }) => <sup className='top-0 ml-[0.2em] text-[0.55em] leading-none font-medium tracking-normal text-muted tabular-nums'>{n}</sup>

// Laid out like the Films and Reading pages: the layout icons, then a tab for every country (or trip, camera or
// colour, as "Filter by" picks), each with its count.
const PhotoGallery = ({ photos }) => {
    const [view, setView] = useState('grid')
    const [by, setBy] = useState('country')   // the category the tabs are for
    const [value, setValue] = useState(null)  // the tab chosen, or null for all photos

    const shown = value ? photos.filter((photo) => photo[by] === value) : photos
    const tabs = [{ value: null, label: 'All', count: photos.length }, ...optionsFor(photos, by).map((option) => ({ ...option, label: option.value }))]

    return (
        <div className='px-[clamp(16px,5.5vw,88px)] pb-24'>
            <div className='mb-10 flex flex-wrap items-center gap-x-8 gap-y-4 text-[13px] leading-[1.4]'>
                {/* two line icons; a short blue bar, like the tabs' underline, slides under the one showing */}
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

                <div role='group' aria-label={categories.find((c) => c.key === by).label}
                className='flex flex-wrap gap-x-[clamp(18px,2vw,28px)] gap-y-2 text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]'>
                    {tabs.map(({ value: tab, label, count }) => {
                        const active = value === tab
                        return (
                            <button key={label} type='button' aria-pressed={active} onClick={() => setValue(tab)}
                            aria-label={`${label}, ${count} ${count === 1 ? 'photo' : 'photos'}`}
                            className={`flex items-start transition-colors hover:text-ink ${active ? 'text-ink' : 'text-muted'}`}>
                                {by === 'colour' && tab && <span aria-hidden='true' className='mt-[0.3em] mr-[0.35em] size-[0.55em] shrink-0 rounded-full' style={{ background: swatch(tab) }}/>}
                                <span className={active ? 'underline decoration-blue-600 decoration-2 underline-offset-[5px]' : ''}>{label}</span>
                                <Count n={count}/>
                            </button>
                        )
                    })}
                </div>

                <label className='flex items-center gap-2 text-muted sm:ml-auto'>
                    Filter by
                    <span className='relative'>
                        <select value={by} onChange={(event) => { setBy(event.target.value); setValue(null) }}
                        className='cursor-pointer appearance-none rounded-sm bg-transparent py-1 pr-6 text-ink outline-none focus-visible:ring-2 focus-visible:ring-blue-600'>
                            {categories.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
                        </select>
                        <ChevronDown size={14} strokeWidth={1.75} aria-hidden='true' className='pointer-events-none absolute top-1/2 right-0.5 -translate-y-1/2'/>
                    </span>
                </label>
            </div>

            <section aria-label='Photos'>
                {photos.length === 0 && <p className='text-center text-[13px] leading-[1.4] text-muted'>No photos up yet.</p>}

                {/* keyed so a new view or filter replays the arrival animation */}
                <ul key={`${view}-${by}-${value}`}
                className={view === 'grid' ? 'columns-2 gap-[clamp(10px,1.4vw,22px)] lg:columns-3' : 'mx-auto max-w-[720px]'}>
                    {shown.map((photo, i) => (
                        <li key={photo.src} className='mb-[clamp(28px,3vw,48px)] animate-tile-in break-inside-avoid' style={{ animationDelay: `${i * 45}ms` }}>
                            <figure>
                                <Image src={photo.src} alt={photo.title} width={photo.width} height={photo.height} placeholder={photo.blur}
                                sizes={view === 'grid' ? '(min-width: 1024px) 30vw, 45vw' : '720px'} className='h-auto w-full rounded-sm'/>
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
