'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FieldList, move } from './fields'
import { sections } from './schemas'
import { primary, secondary } from './buttons'

// The editor: a tab for each file in /content, a list of its items (books, entries, projects) or its fields
// (Home, About), and a bar along the bottom to save, which commits the file to GitHub.

const same = (doc) => doc && JSON.stringify(doc.data) === doc.saved

const Thumb = ({ src }) => src && /\.(jpe?g|png|webp|avif)$/i.test(src)
    // eslint-disable-next-line @next/next/no-img-element -- a small preview; covers can be freshly uploaded paths
    ? <img src={src} alt='' onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} className='h-12 w-8 shrink-0 rounded-[3px] bg-step object-cover shadow-sm'/>
    : <span className='h-12 w-8 shrink-0 rounded-[3px] bg-step'/>

// The list of books, entries or projects. Tap one to edit it.
const Items = ({ section, list, onOpen, onAdd }) => (
    <div>
        <div className='mb-3 flex items-center justify-between'>
            <p className='text-[13px] text-muted'>{list.length} {list.length === 1 ? section.itemName : `${section.itemName === 'entry' ? 'entries' : `${section.itemName}s`}`}</p>
            <button type='button' onClick={onAdd} className={secondary}>+ New {section.itemName}</button>
        </div>
        <ul className='overflow-hidden rounded-2xl bg-white'>
            {list.map((item, i) => (
                <li key={i} className='border-b border-step last:border-b-0'>
                    <button type='button' onClick={() => onOpen(i)} className='flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-ground/70'>
                        {section.file === 'books' && <Thumb src={item.cover}/>}
                        <span className='min-w-0 flex-1'>
                            <span className='block truncate text-[15px] leading-[1.35]'>{section.title(item)}</span>
                            <span className='block truncate text-[13px] leading-[1.4] text-muted'>{section.detail(item)}</span>
                        </span>
                        <span aria-hidden='true' className='text-muted'>›</span>
                    </button>
                </li>
            ))}
        </ul>
    </div>
)

// One book, entry or project.
const Item = ({ section, list, index, onBack, onChange, onMove, onRemove }) => {
    const item = list[index]
    return (
        <div>
            <button type='button' onClick={onBack} className='mb-4 inline-flex h-10 items-center gap-1 text-[15px] text-blue-600'>
                <span aria-hidden='true' className='text-[20px] leading-none'>‹</span> All {section.label === 'Reading' ? 'books' : section.label.toLowerCase()}
            </button>
            <div className='mb-5 flex items-start justify-between gap-3'>
                <h2 className='min-w-0 text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] leading-[1.15] font-medium tracking-[-0.02em]'>{section.title(item)}</h2>
            </div>
            <div className='rounded-2xl bg-white p-4 sm:p-6'>
                <FieldList fields={section.fields} item={item} onChange={onChange}/>
            </div>
            <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
                {section.file !== 'journal'
                    ? <span className='flex gap-2'>
                        <button type='button' className={secondary} disabled={index === 0} onClick={() => onMove(index - 1)}>Move up</button>
                        <button type='button' className={secondary} disabled={index === list.length - 1} onClick={() => onMove(index + 1)}>Move down</button>
                    </span>
                    : <span className='text-[13px] text-muted'>Entries are ordered by date.</span>}
                <button type='button' onClick={onRemove} className='h-11 px-2 text-[15px] text-[#b3261e]'>Delete {section.itemName}</button>
            </div>
        </div>
    )
}

const Editor = () => {
    const [tab, setTab] = useState(sections[0].file)
    const [docs, setDocs] = useState({})       // file → { data, sha, saved: the data as last saved, as JSON }
    const [failed, setFailed] = useState({})   // file → why it didn't load
    const [open, setOpen] = useState(null)     // the index of the item being edited, in a list
    const [status, setStatus] = useState(null) // { kind: 'saving' | 'saved' | 'error' | 'conflict' | 'signed-out', text, link }
    const pushed = useRef(false)
    const section = sections.find((s) => s.file === tab)
    const doc = docs[tab]

    const load = useCallback((file) => {
        fetch(`/api/admin/content/${file}`, { cache: 'no-store' })
            .then(async (response) => {
                const result = await response.json()
                if (!response.ok) throw new Error(result.error)
                setDocs((all) => ({ ...all, [file]: { data: result.data, sha: result.sha, saved: JSON.stringify(result.data) } }))
                setFailed((all) => ({ ...all, [file]: null }))
            })
            .catch((error) => setFailed((all) => ({ ...all, [file]: error.message || 'Couldn’t load it.' })))
    }, [])

    useEffect(() => { if (!docs[tab] && !failed[tab]) load(tab) }, [tab, docs, failed, load])

    // Leaving with unsaved changes asks first.
    const unsaved = Object.values(docs).some((d) => !same(d))
    useEffect(() => {
        if (!unsaved) return
        const warn = (event) => event.preventDefault()
        window.addEventListener('beforeunload', warn)
        return () => window.removeEventListener('beforeunload', warn)
    }, [unsaved])

    // Opening an item adds a step to the browser's history, so swiping back on a phone returns to the list.
    useEffect(() => {
        const back = () => { pushed.current = false; setOpen(null) }
        window.addEventListener('popstate', back)
        return () => window.removeEventListener('popstate', back)
    }, [])
    const openItem = (index) => {
        setOpen(index)
        window.scrollTo(0, 0)
        if (!pushed.current) { window.history.pushState({ editing: true }, ''); pushed.current = true }
    }
    const closeItem = () => (pushed.current ? window.history.back() : setOpen(null))

    const setData = (data) => {
        setDocs((all) => ({ ...all, [tab]: { ...all[tab], data } }))
        if (status?.kind === 'saved' || status?.kind === 'error') setStatus(null)
    }
    const switchTab = (file) => {
        if (pushed.current) window.history.back()
        setOpen(null)
        setTab(file)
        setStatus((s) => (s?.kind === 'saving' ? s : null))
    }

    const save = async () => {
        let data = doc.data
        let index = open
        if (section.tidy) {
            const tidied = section.tidy(data)
            // the open entry may move when the list is sorted by date, so follow it by its address
            if (open != null) index = tidied.findIndex((item) => item.slug === section.tidy([data[open]])[0].slug)
            data = tidied
        }
        const problem = section.check?.(data).find(Boolean)
        if (problem) return setStatus({ kind: 'error', text: problem })
        setStatus({ kind: 'saving', text: 'Saving…' })
        try {
            const response = await fetch(`/api/admin/content/${tab}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data, sha: doc.sha }),
            })
            const result = await response.json()
            if (!response.ok) {
                const kind = response.status === 409 ? 'conflict' : response.status === 401 ? 'signed-out' : 'error'
                return setStatus({ kind, text: result.error })
            }
            setDocs((all) => ({ ...all, [tab]: { data, sha: result.sha, saved: JSON.stringify(data) } }))
            if (open != null) setOpen(index >= 0 ? index : null)
            setStatus({ kind: 'saved', text: 'Saved. The site updates in about a minute.', link: result.commit })
        } catch {
            setStatus({ kind: 'error', text: 'That didn’t save. Check your connection and try again.' })
        }
    }

    const discard = () => {
        setDocs((all) => ({ ...all, [tab]: { ...all[tab], data: JSON.parse(all[tab].saved) } }))
        if (open != null && open >= JSON.parse(doc.saved).length) closeItem()
        setStatus(null)
    }

    const list = Array.isArray(doc?.data) ? doc.data : null
    const changed = doc && !same(doc)

    return (
        <div className='max-w-[44rem] pb-28'>
            <nav aria-label='What to edit' className='-mx-[clamp(16px,5.5vw,88px)] mb-6 overflow-x-auto px-[clamp(16px,5.5vw,88px)] [scrollbar-width:none]'>
                <div className='inline-flex gap-1 rounded-full bg-step p-1 [-webkit-tap-highlight-color:transparent]'>
                    {sections.map((s) => (
                        <button key={s.file} type='button' aria-pressed={tab === s.file} onClick={() => switchTab(s.file)}
                        className={`relative h-9 shrink-0 rounded-full px-4 text-[15px] transition-colors ${tab === s.file ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
                            {s.label}
                            {docs[s.file] && !same(docs[s.file]) && <span aria-label='unsaved changes' className='absolute top-1.5 right-1.5 size-1.5 rounded-full bg-blue-600'/>}
                        </button>
                    ))}
                </div>
            </nav>

            {failed[tab]
                ? <div className='rounded-2xl bg-white p-5 text-[15px]'>
                    <p>{failed[tab]}</p>
                    <button type='button' className={`${secondary} mt-4`} onClick={() => setFailed((all) => ({ ...all, [tab]: null }))}>Try again</button>
                </div>
                : !doc
                    ? <p className='text-[15px] text-muted'>Loading…</p>
                    : list
                        ? open == null || !list[open]
                            ? <Items section={section} list={list}
                            onOpen={openItem}
                            onAdd={() => { setData([section.newItem(), ...list]); openItem(0) }}/>
                            : <Item section={section} list={list} index={open} onBack={closeItem}
                            onChange={(item) => setData(list.map((v, i) => (i === open ? item : v)))}
                            onMove={(to) => { setData(move(list, open, to)); setOpen(to) }}
                            onRemove={() => {
                                if (!window.confirm(`Delete “${section.title(list[open])}”? It’s gone once you save.`)) return
                                setData(list.filter((_, i) => i !== open))
                                closeItem()
                            }}/>
                        : <div className='rounded-2xl bg-white p-4 sm:p-6'>
                            <FieldList fields={section.fields} item={doc.data} onChange={setData}/>
                        </div>}

            {(changed || status) && (
                <div className='fixed inset-x-0 bottom-0 z-40 border-t border-step bg-white/90 px-[clamp(16px,5.5vw,88px)] pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md'>
                    <div className='flex items-center justify-between gap-3'>
                        <p role='status' className={`min-w-0 text-[13px] leading-[1.4] ${status?.kind === 'error' || status?.kind === 'conflict' || status?.kind === 'signed-out' ? 'text-[#b3261e]' : 'text-muted'}`}>
                            {status?.text ?? 'Unsaved changes'}
                            {status?.link && <> <a href={status.link} target='_blank' rel='noopener noreferrer' className='text-blue-600'>See the commit</a></>}
                        </p>
                        <span className='flex shrink-0 gap-2'>
                            {status?.kind === 'conflict' && <button type='button' className={secondary} onClick={() => { setStatus(null); closeItem(); setDocs((all) => ({ ...all, [tab]: undefined })) }}>Reload</button>}
                            {status?.kind === 'signed-out' && <a href='/api/admin/login' className={secondary}>Sign in</a>}
                            {changed && status?.kind !== 'saving' && <button type='button' className={secondary} onClick={discard}>Discard</button>}
                            {changed && <button type='button' className={primary} disabled={status?.kind === 'saving'} onClick={save}>Save</button>}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Editor
