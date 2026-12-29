'use client'

import { genres } from '../data/genres'
import { categories } from '../data/journal'
import { pages } from '../data/credits'
import { kinds as projectKinds } from '../data/projects'  // `kinds` below is the journal's block kinds
import { FieldList, Grow, input, ItemActions, move } from './fields'

// What the editor shows for each file in /content. Fields are described in fields.jsx.

const today = () => new Date().toISOString().slice(0, 10)
export const slugify = (text = '') => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
// A copy of `item` without `keys`.
const omit = (item, ...keys) => Object.fromEntries(Object.entries(item).filter(([key]) => !keys.includes(key)))
const percent = (progress) => (progress == null ? '' : Math.round(progress * 100))

// ---- Reading -------------------------------------------------------------------------------------------------

const stage = (book) => (book.read ? 'read' : book.tbr ? 'tbr' : 'reading')
const stageLabel = { reading: 'Currently reading', read: 'Read', tbr: 'To be read' }

// Where a book stands is spread over `read`, `tbr` and `progress`; this sets all three from one choice.
const BookStatus = ({ item, setItem, id }) => {
    const now = stage(item)
    const choose = (next) => {
        const rest = omit(item, 'read', 'tbr', 'progress')
        if (next === 'read') setItem({ ...rest, read: typeof item.read === 'number' ? item.read : new Date().getFullYear() })
        else if (next === 'tbr') setItem({ ...rest, tbr: true })
        else setItem({ ...rest, ...(item.progress != null && { progress: item.progress }) })
    }
    return (
        <div className='grid grid-cols-[minmax(0,1fr)] gap-4'>
            <div>
                <span className='mb-1.5 block text-[13px] font-medium'>Status</span>
                <div role='radiogroup' aria-label='Status' className='grid grid-cols-3 rounded-full bg-step p-0.5 text-[13px]'>
                    {['reading', 'read', 'tbr'].map((key) => (
                        <button key={key} type='button' role='radio' aria-checked={now === key} onClick={() => choose(key)}
                        className={`h-9 rounded-full px-2 transition-colors ${now === key ? 'bg-white text-ink shadow-sm' : 'text-muted'}`}>
                            {{ reading: 'Reading', read: 'Read', tbr: 'To read' }[key]}
                        </button>
                    ))}
                </div>
            </div>
            {now === 'reading' && (
                <label htmlFor={id} className='block'>
                    <span className='mb-1.5 block text-[13px] font-medium'>How far through (%)</span>
                    <input id={id} type='number' inputMode='numeric' min={0} max={100} className={input} value={percent(item.progress)} placeholder='Leave empty to hide the bar'
                    onChange={(event) => {
                        const rest = omit(item, 'progress')
                        const value = event.target.value
                        setItem(value === '' ? rest : { ...rest, progress: Math.min(100, Math.max(0, Number(value))) / 100 })
                    }}/>
                </label>
            )}
            {now === 'read' && (
                <label htmlFor={id} className='block'>
                    <span className='mb-1.5 block text-[13px] font-medium'>Year finished</span>
                    <input id={id} type='number' inputMode='numeric' className={input} value={typeof item.read === 'number' ? item.read : ''} placeholder='Leave empty if you don’t remember'
                    onChange={(event) => setItem({ ...item, read: event.target.value === '' ? true : Number(event.target.value) })}/>
                </label>
            )}
        </div>
    )
}

// The book's real size in mm, which sets how it stands on the shelf.
const BookSize = ({ item, setItem }) => {
    const size = item.size ?? []
    const change = (i, value) => {
        const next = [0, 1, 2].map((j) => (j === i ? (value === '' ? null : Number(value)) : size[j] ?? null))
        const rest = omit(item, 'size')
        setItem(next.every((v) => v == null) ? rest : { ...rest, size: next })
    }
    return (
        <div>
            <span className='mb-1.5 block text-[13px] leading-[1.4] font-medium'>Size in mm</span>
            <span className='mb-1.5 block text-[13px] leading-[1.4] text-muted'>Height, width and thickness, for the shelf. Optional.</span>
            <div className='grid grid-cols-3 gap-2'>
                {['Height', 'Width', 'Thick'].map((label, i) => (
                    <input key={label} type='number' inputMode='numeric' aria-label={`${label} in mm`} placeholder={label} className={input}
                    value={size[i] ?? ''} onChange={(event) => change(i, event.target.value)}/>
                ))}
            </div>
        </div>
    )
}

export const books = {
    file: 'books',
    label: 'Reading',
    itemName: 'book',
    title: (book) => book.title || 'Untitled book',
    detail: (book) => [book.author, stageLabel[stage(book)] + (typeof book.read === 'number' ? ` ${book.read}` : book.progress != null && !book.read && !book.tbr ? ` · ${percent(book.progress)}%` : '')].filter(Boolean).join(' · '),
    newItem: () => ({ title: '', author: '', tbr: true, genres: [] }),
    fields: [
        { key: 'title', label: 'Title', keep: true },
        { key: 'author', label: 'Written by', keep: true },
        { key: 'status', type: 'custom', render: (props) => <BookStatus {...props}/> },
        { key: 'cover', label: 'Cover', type: 'image', name: (book) => `cover-${book.title}` },
        { key: 'summary', label: 'What it’s about', type: 'textarea', hint: 'A sentence or two.' },
        { key: 'review', label: 'How I found it', type: 'textarea', rows: 4, hint: 'Your review. A blank line starts a new paragraph.' },
        { key: 'rating', label: 'My rating', type: 'number', min: 0, max: 5, step: 0.5, placeholder: 'Out of 5, halves allowed', hint: 'Shown as stars under the cover once it’s read.' },
        { key: 'take', label: 'In a line', placeholder: 'What you thought, in a few words', hint: 'Shown under the cover once it’s read.' },
        { key: 'genres', label: 'Genres', type: 'chips', options: genres.map(({ key, label }) => ({ value: key, label })), keep: true },
        { key: 'publisher', label: 'Publisher', hint: 'Of your copy.' },
        { key: 'published', label: 'First published', type: 'number', placeholder: 'Year' },
        { key: 'translator', label: 'Translated by' },
        { key: 'size', type: 'custom', render: (props) => <BookSize {...props}/> },
    ],
    check: (list) => list.map((book, i) => !book.title?.trim() ? `Book ${i + 1} needs a title.`
        : !book.author?.trim() ? `“${book.title}” needs an author.`
        : book.size && !book.size.every((v) => v > 0) ? `“${book.title}” needs all three sizes, or none.`
        : book.rating != null && !(book.rating >= 0 && book.rating <= 5 && book.rating * 2 === Math.round(book.rating * 2)) ? `“${book.title}”’s rating needs to be 0 to 5, in halves.`
        : null),
}

// ---- Journal -------------------------------------------------------------------------------------------------

// A journal body is a list of blocks: 'text' is a paragraph, and { heading }, { quote, by } and { list } the rest.
const kinds = [
    { key: 'paragraph', label: 'Paragraph' },
    { key: 'heading', label: 'Heading' },
    { key: 'quote', label: 'Quote' },
    { key: 'list', label: 'List' },
]
const kindOf = (block) => (typeof block === 'string' ? 'paragraph' : block.heading != null ? 'heading' : block.quote != null ? 'quote' : 'list')
const textOf = (block) => (typeof block === 'string' ? block : block.heading ?? block.quote ?? (block.list ?? []).join('\n'))
const asKind = (kind, text) => ({
    paragraph: text,
    heading: { heading: text },
    quote: { quote: text },
    list: { list: text.split('\n').filter((line) => line.trim()) },
})[kind]

const Blocks = ({ item, setItem }) => {
    const body = item.body ?? []
    const change = (next) => setItem({ ...item, body: next })
    const update = (i, block) => change(body.map((b, j) => (j === i ? block : b)))
    return (
        <div>
            <span className='mb-1.5 block text-[13px] font-medium'>The writing</span>
            <div className='grid grid-cols-[minmax(0,1fr)] gap-3'>
                {body.map((block, i) => {
                    const kind = kindOf(block)
                    return (
                        <div key={i} className='rounded-2xl border border-step bg-white p-3'>
                            <div className='mb-2 flex items-center justify-between gap-2'>
                                <select aria-label='Kind of block' value={kind} onChange={(event) => update(i, asKind(event.target.value, textOf(block)))}
                                className='h-9 rounded-full bg-step px-3 text-[13px] text-ink outline-none'>
                                    {kinds.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
                                </select>
                                <ItemActions index={i} count={body.length} label='block' onMove={(to) => change(move(body, i, to))} onRemove={() => change(body.filter((_, j) => j !== i))}/>
                            </div>
                            {kind === 'paragraph' && <Grow aria-label='Paragraph' value={block} onChange={(text) => update(i, text)}/>}
                            {kind === 'heading' && <input aria-label='Heading' className={`${input} font-medium`} value={block.heading} onChange={(event) => update(i, { heading: event.target.value })}/>}
                            {kind === 'quote' && (
                                <div className='grid grid-cols-[minmax(0,1fr)] gap-2'>
                                    <Grow aria-label='Quote' rows={2} value={block.quote} onChange={(text) => update(i, { ...block, quote: text })}/>
                                    <input aria-label='Who said it' placeholder='Who said it (optional)' className={input} value={block.by ?? ''}
                                    onChange={(event) => update(i, event.target.value ? { ...block, by: event.target.value } : omit(block, 'by'))}/>
                                </div>
                            )}
                            {kind === 'list' && (
                                <>
                                    <Grow aria-label='List, one item per line' rows={3} value={(block.list ?? []).join('\n')}
                                    onChange={(text) => update(i, { list: text.split('\n') })}/>
                                    <span className='mt-1 block text-[12px] text-muted'>One item per line.</span>
                                </>
                            )}
                        </div>
                    )
                })}
            </div>
            <div className='mt-3 flex flex-wrap gap-2'>
                {kinds.map(({ key, label }) => (
                    <button key={key} type='button' onClick={() => change([...body, asKind(key, '')])}
                    className='inline-flex h-10 items-center rounded-full border border-dashed border-[#c7c7cc] px-4 text-[13px] text-muted transition-colors hover:border-ink hover:text-ink'>
                        + {label}
                    </button>
                ))}
            </div>
        </div>
    )
}

export const journal = {
    file: 'journal',
    label: 'Journal',
    itemName: 'entry',
    title: (entry) => entry.title || 'Untitled entry',
    detail: (entry) => [entry.date, categories.find((c) => c.key === entry.category)?.label, entry.draft && 'TBC', entry.unlisted && 'Unlisted'].filter(Boolean).join(' · '),
    newItem: () => ({ slug: '', title: '', category: categories[0].key, date: today(), summary: '', body: [''] }),
    // the list in the file is kept newest first, like the Journal page
    tidy: (list) => list
        .map((entry) => ({ ...entry, slug: entry.slug || slugify(entry.title), body: (entry.body ?? []).map((b) => (b.list ? { list: b.list.filter((l) => l.trim()) } : b)).filter((b) => textOf(b).trim()) }))
        .sort((a, b) => b.date.localeCompare(a.date)),
    fields: [
        { key: 'title', label: 'Title', keep: true },
        { key: 'summary', label: 'Summary', type: 'textarea', rows: 2, hint: 'One or two sentences, shown in the list and under the title.', keep: true },
        { key: 'category', label: 'Category', type: 'select', keep: true, options: categories.map(({ key, label }) => ({ value: key, label })) },
        { key: 'date', label: 'Published', type: 'date', keep: true },
        { key: 'updated', label: 'Last updated', type: 'date', hint: 'Optional, shown beside the date.' },
        { key: 'body', type: 'custom', render: (props) => <Blocks {...props}/> },
        { key: 'sources', label: 'Further reading', type: 'list', itemName: 'Link', newItem: () => ({ label: '', href: '' }), itemTitle: (s) => s.label,
            fields: [{ key: 'label', label: 'Name', keep: true }, { key: 'href', label: 'Link', type: 'url', keep: true, placeholder: 'https://' }] },
        { key: 'draft', label: 'TBC (not finished yet)', type: 'checkbox' },
        { key: 'unlisted', label: 'Unlisted (only people with the link)', type: 'checkbox' },
        { key: 'slug', label: 'Address', lowercase: true, hint: 'The end of its link, like on-arguing-well. Left empty, it’s made from the title.' },
    ],
    check: (list) => [
        ...list.map((entry) => !entry.title?.trim() ? 'Every entry needs a title.' : !/^\d{4}-\d{2}-\d{2}$/.test(entry.date ?? '') ? `“${entry.title}” needs a date.` : !entry.summary?.trim() ? `“${entry.title}” needs a summary.` : !entry.body?.length ? `“${entry.title}” needs some writing.` : !/^[a-z0-9-]+$/.test(entry.slug) ? `“${entry.title}” has an address with characters other than a–z, 0–9 and dashes.` : null),
        ...list.map((entry, i) => list.findIndex((other) => other.slug === entry.slug) !== i ? `Two entries have the address “${entry.slug}”.` : null),
    ],
}

// ---- Projects ------------------------------------------------------------------------------------------------

export const projects = {
    file: 'projects',
    label: 'Projects',
    itemName: 'project',
    title: (project) => project.title || 'Untitled project',
    detail: (project) => [project.role, project.timeline].filter(Boolean).join(' · '),
    newItem: () => ({ slug: '', title: '', summary: '', role: '', timeline: '', stack: [], links: [], sections: [{ heading: 'Overview', body: '' }] }),
    tidy: (list) => list.map((project) => ({ ...project, slug: project.slug || slugify(project.title) })),
    fields: [
        { key: 'title', label: 'Title', keep: true },
        { key: 'summary', label: 'Summary', type: 'textarea', rows: 2, keep: true },
        // left empty, a project counts as software engineering, the first group
        { key: 'kind', label: 'Group', type: 'select', hint: 'Which list it sits in on the Projects page.', placeholder: projectKinds[0].label, options: projectKinds.slice(1).map(({ key, label }) => ({ value: key, label })) },
        { key: 'role', label: 'Role' },
        { key: 'timeline', label: 'When', placeholder: 'Mar – Jul 2024' },
        { key: 'cover', label: 'Cover', type: 'image', hint: 'A photo, or the path to a video (.mp4) already in /public.', name: (project) => `project-${project.title}` },
        { key: 'wip', label: 'Work in progress (cover blurred, links say “Available soon”)', type: 'checkbox' },
        { key: 'draft', label: 'TBC (still being written up)', type: 'checkbox' },
        { key: 'stack', label: 'Built with', type: 'strings', itemName: 'tool', hint: 'For design work, the tools you used.' },
        { key: 'links', label: 'Links', type: 'list', itemName: 'Link', newItem: () => ({ label: '', href: '' }), itemTitle: (l) => l.label,
            fields: [{ key: 'label', label: 'Name', keep: true }, { key: 'href', label: 'Link', type: 'url', keep: true, placeholder: 'https://' }] },
        { key: 'sections', label: 'Write-up', type: 'list', itemName: 'Section', newItem: () => ({ heading: '', body: '' }), itemTitle: (s) => s.heading,
            fields: [
                { key: 'heading', label: 'Heading', keep: true },
                { key: 'body', label: 'Text', type: 'textarea', hidden: (s) => s.diagram, hint: 'Each new line is a new paragraph. Start lines with 1., 2., 3. for a numbered list, or with - for dot points.' },
                { key: 'pictures', label: 'Pictures', type: 'list', itemName: 'Picture', hidden: (s) => s.diagram, newItem: () => ({ caption: '' }), itemTitle: (p) => p.caption,
                    hint: 'Shown two across under the text. One without a photo yet shows as a grey square.',
                    fields: [{ key: 'src', label: 'Photo', type: 'image', name: (p) => `project-picture-${p.caption || 'untitled'}` }, { key: 'caption', label: 'Caption' }] },
                { key: 'diagram', label: 'Diagram', type: 'custom', render: ({ item }) => item.diagram
                    ? <p className='rounded-xl bg-white px-3.5 py-2.5 text-[13px] leading-[1.45] text-muted'>This section is a diagram. It stays as it is; change it on a computer.</p>
                    : null },
            ] },
        { key: 'slug', label: 'Address', lowercase: true, hint: 'The end of its link, like /projects/fortus. Left empty, it’s made from the title.' },
    ],
    check: (list) => [
        ...list.map((project) => !project.title?.trim() ? 'Every project needs a title.' : !project.summary?.trim() ? `“${project.title}” needs a summary.` : !/^[a-z0-9-]+$/.test(project.slug) ? `“${project.title}” has an address with characters other than a–z, 0–9 and dashes.` : null),
        ...list.map((project, i) => list.findIndex((other) => other.slug === project.slug) !== i ? `Two projects have the address “${project.slug}”.` : null),
    ],
}

// ---- Home and About ------------------------------------------------------------------------------------------

const worked = { '/journal': 'counts your journal entries', '/reading': 'counts the books on the go' }

export const home = {
    file: 'home',
    label: 'Home',
    fields: [
        { key: 'profile', type: 'custom', render: ({ item, setItem }) => (
            <Section title='About you' hint='Shown in the footer and the placard on the home page.'>
                <ProfileFields item={item.profile} setItem={(profile) => setItem({ ...item, profile })}/>
            </Section>
        ) },
        { key: 'objects', label: 'Tiles', type: 'list', fixed: true, itemName: 'Tile', itemTitle: (o) => `${o.object} → ${o.section}`,
            hint: 'Each tile’s caption shows the object and a detail, and changes to the section and a note when you hover.',
            fields: [
                { key: 'object', label: 'Object', keep: true },
                { key: 'detail', label: 'Detail' },
                { key: 'section', label: 'Section', keep: true },
                { key: 'note', label: 'Note', hidden: (o) => worked[o.href] },
                { key: 'hidden', label: 'Hidden (taken off the home page for now)', type: 'checkbox' },
                { key: 'worked', type: 'custom', render: ({ item }) => worked[item.href]
                    ? <p className='text-[13px] leading-[1.45] text-muted'>Its note is filled in for you: it {worked[item.href]}.</p>
                    : null },
            ] },
    ],
}

const profileFields = [
    { key: 'name', label: 'Name', keep: true },
    { key: 'role', label: 'Role' },
    { key: 'current', label: 'Where you are now', placeholder: 'currently at …' },
    { key: 'location', label: 'Location' },
    { key: 'email', label: 'Email', type: 'email', keep: true },
    { key: 'resume', label: 'Résumé', hint: 'The path to the PDF in /public.' },
]

export const about = {
    file: 'about',
    label: 'About',
    fields: [
        { key: 'intro', label: 'Opening line', type: 'textarea', rows: 2, keep: true, hint: 'The large sentence at the top.' },
        { key: 'paragraphs', label: 'Paragraphs', type: 'strings', multiline: true, itemName: 'paragraph', keep: true },
        { key: 'closing', label: 'Last line', type: 'textarea', rows: 2, keep: true, hint: 'Followed by “Reach out, and let’s talk.”, which links to your email.' },
    ],
}

// ---- Credits -------------------------------------------------------------------------------------------------

const isInspiration = (credit) => credit.kind === 'inspiration'

export const credits = {
    file: 'credits',
    label: 'Credits',
    itemName: 'credit',
    title: (credit) => credit.name || 'Unnamed service',
    detail: (credit) => credit.kind === 'inspiration' ? 'Inspiration' : [credit.how, credit.soon && 'coming soon'].filter(Boolean).join(' · '),
    newItem: () => ({ name: '', href: '', what: '', how: '', page: pages[0].value }),
    fields: [
        { key: 'kind', label: 'Section', type: 'select', options: [{ value: 'inspiration', label: 'Inspiration' }], placeholder: 'Data' },
        { key: 'name', label: 'Name', keep: true, placeholder: 'Spotify' },
        { key: 'href', label: 'Link', type: 'url', keep: true, placeholder: 'https://' },
        { key: 'what', label: 'What it supplies', type: 'textarea', rows: 2, hint: 'For inspiration, what you took from it (optional).' },
        { key: 'how', label: 'How', placeholder: 'Spotify Web API', hidden: isInspiration },
        { key: 'page', label: 'Used on', type: 'select', options: pages, hidden: isInspiration },
        { key: 'note', label: 'Small print', type: 'textarea', rows: 2, hint: 'Any attribution the service asks for.', hidden: isInspiration },
        { key: 'soon', label: 'Coming soon (not in use yet)', type: 'checkbox', hidden: isInspiration },
    ],
    check: (list) => list.map((credit) => !credit.name?.trim() ? 'Every credit needs a name.'
        : credit.kind !== 'inspiration' && !credit.what?.trim() ? `“${credit.name}” needs to say what it supplies.` : null),
}

const Section = ({ title, hint, children }) => (
    <section className='border-b border-step pb-6'>
        <h2 className='text-[15px] font-medium'>{title}</h2>
        {hint && <p className='mt-0.5 text-[13px] text-muted'>{hint}</p>}
        <div className='mt-4'>{children}</div>
    </section>
)
const ProfileFields = ({ item, setItem }) => <FieldList fields={profileFields} item={item} onChange={setItem}/>

export const sections = [books, journal, projects, home, about, credits]
