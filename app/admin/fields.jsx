'use client'

import { useId, useLayoutEffect, useRef, useState } from 'react'

// The form pieces the editor is built from. A field is described by an object like
//   { key: 'title', label: 'Title', type: 'text' }
// and FieldList shows a list of them for one item, handing back a changed copy of the item on every edit.
// Keys the fields don't mention are kept as they are, so the editor never drops anything it doesn't show.
//
// Types: text, url, email, textarea, number, date, checkbox, select (`options`), chips (`options`, several at once),
// strings (a list of lines; `multiline` for paragraphs), list (a list of items with their own `fields`),
// image (a path, with a button to upload a photo), and custom (`render({ item, setItem })` edits the whole item).
// Any field can have a `hint`, a `placeholder`, `hidden(item)` to leave it out, and `keep` to keep it when empty.

// 16px text keeps iPhones from zooming in on a field when it's tapped.
export const input = 'block w-full rounded-xl border border-step bg-white px-3.5 py-2.5 text-[16px] leading-[1.4] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-[#a1a1a6] focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15'
const small = 'inline-flex h-9 items-center justify-center rounded-full px-3 text-[13px] text-muted transition-colors hover:bg-step hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent'
const add = 'inline-flex h-10 items-center gap-1.5 rounded-full border border-dashed border-[#c7c7cc] px-4 text-[13px] text-muted transition-colors hover:border-ink hover:text-ink'

// An emptied value is left out of the item rather than saved as '' (unless the field says to keep it).
const set = (item, field, value) => {
    const next = { ...item }
    const empty = value === undefined || value === '' || value === false || (Array.isArray(value) && value.length === 0)
    if (empty && !field.keep) delete next[field.key]
    else next[field.key] = value
    return next
}

export const move = (list, from, to) => {
    if (to < 0 || to >= list.length) return list
    const next = [...list]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    return next
}

const Label = ({ htmlFor, children, hint }) => (
    <span className='mb-1.5 block'>
        <label htmlFor={htmlFor} className='text-[13px] leading-[1.4] font-medium'>{children}</label>
        {hint && <span className='block text-[13px] leading-[1.4] text-muted'>{hint}</span>}
    </span>
)

// A textarea that grows with what's written in it.
export const Grow = ({ value, onChange, rows = 3, ...props }) => {
    const ref = useRef(null)
    useLayoutEffect(() => {
        const el = ref.current
        el.style.height = 'auto'
        el.style.height = `${el.scrollHeight + 2}px`
    }, [value])
    return <textarea ref={ref} rows={rows} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className={`${input} resize-none`} {...props}/>
}

// Up, down and remove, for an item in a list.
export const ItemActions = ({ index, count, onMove, onRemove, label }) => (
    <span className='flex shrink-0 items-center'>
        <button type='button' className={small} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${label} up`}>↑</button>
        <button type='button' className={small} disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label={`Move ${label} down`}>↓</button>
        {onRemove && <button type='button' className={`${small} hover:text-[#b3261e]`} onClick={onRemove} aria-label={`Remove ${label}`}>Remove</button>}
    </span>
)

const Strings = ({ id, field, value = [], onChange }) => (
    <div className='grid grid-cols-[minmax(0,1fr)] gap-2'>
        {value.map((line, i) => (
            <div key={i} className='grid grid-cols-[minmax(0,1fr)] gap-1'>
                {field.multiline
                    ? <Grow id={i === 0 ? id : undefined} value={line} onChange={(text) => onChange(value.map((v, j) => j === i ? text : v))}/>
                    : <input id={i === 0 ? id : undefined} className={input} value={line} onChange={(event) => onChange(value.map((v, j) => j === i ? event.target.value : v))}/>}
                <span className='flex justify-end'>
                    <ItemActions index={i} count={value.length} label={field.itemName ?? 'line'}
                    onMove={(to) => onChange(move(value, i, to))} onRemove={() => onChange(value.filter((_, j) => j !== i))}/>
                </span>
            </div>
        ))}
        <span><button type='button' className={add} onClick={() => onChange([...value, ''])}>+ Add {field.itemName ?? 'line'}</button></span>
    </div>
)

// A list of small items (links, sections, sources), each in its own card, edited in place.
const List = ({ field, value = [], onChange }) => (
    <div className='grid grid-cols-[minmax(0,1fr)] gap-3'>
        {value.map((item, i) => (
            <div key={i} className='rounded-2xl border border-step bg-ground/60 p-3.5'>
                <div className='mb-2 flex items-center justify-between gap-2'>
                    <span className='min-w-0 truncate text-[13px] font-medium'>{field.itemTitle?.(item, i) || `${field.itemName ?? 'Item'} ${i + 1}`}</span>
                    <ItemActions index={i} count={value.length} label={field.itemName ?? 'item'}
                    onMove={(to) => onChange(move(value, i, to))} onRemove={field.fixed ? null : () => onChange(value.filter((_, j) => j !== i))}/>
                </div>
                <FieldList fields={field.fields} item={item} onChange={(next) => onChange(value.map((v, j) => j === i ? next : v))}/>
            </div>
        ))}
        {!field.fixed && <span><button type='button' className={add} onClick={() => onChange([...value, field.newItem?.() ?? {}])}>+ Add {field.itemName?.toLowerCase() ?? 'item'}</button></span>}
    </div>
)

// Photos picked on a phone are shrunk to a JPEG no more than 1600px across before they're uploaded.
const shrink = async (file) => {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86))
}

// Photos uploaded in this visit aren't on the live site until it redeploys, so their previews come from here.
const uploaded = new Map()

const ImageField = ({ id, field, value, item, onChange }) => {
    const [status, setStatus] = useState(null)
    const picker = useRef(null)
    const preview = value && (uploaded.get(value) ?? (/\.(jpe?g|png|webp|gif|avif)$/i.test(value) ? value : null))
    const upload = async (file) => {
        if (!file) return
        setStatus('Uploading…')
        try {
            const image = await shrink(file)
            const form = new FormData()
            form.append('image', image, 'photo.jpg')
            form.append('name', field.name?.(item) ?? 'image')
            const response = await fetch('/api/admin/upload', { method: 'POST', body: form })
            const result = await response.json()
            if (!response.ok) throw new Error(result.error)
            uploaded.set(result.path, URL.createObjectURL(image))
            onChange(result.path)
            setStatus('Uploaded. Save to use it.')
        } catch (error) {
            setStatus(error.message || 'That didn’t upload. Try again.')
        }
    }
    return (
        <div className='flex items-start gap-3'>
            {preview
                // eslint-disable-next-line @next/next/no-img-element -- a preview of any path, including ones not deployed yet
                ? <img src={preview} alt='' onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} className='h-24 w-auto max-w-24 shrink-0 rounded-md object-cover shadow-sm'/>
                : <span className='grid h-24 w-16 shrink-0 place-items-center rounded-md bg-step text-[11px] text-muted'>None</span>}
            <div className='grid min-w-0 flex-1 gap-2'>
                <input id={id} className={input} value={value ?? ''} placeholder='/cover.jpg' onChange={(event) => onChange(event.target.value)}/>
                <span className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                    <button type='button' className={add} onClick={() => picker.current.click()}>Upload a photo</button>
                    {status && <span role='status' className='text-[13px] text-muted'>{status}</span>}
                </span>
                <input ref={picker} type='file' accept='image/*' hidden onChange={(event) => { upload(event.target.files[0]); event.target.value = '' }}/>
            </div>
        </div>
    )
}

const Toggle = ({ id, checked, onChange, children }) => (
    <label htmlFor={id} className='flex cursor-pointer items-center justify-between gap-4 py-1'>
        <span className='text-[15px]'>{children}</span>
        <input id={id} type='checkbox' checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} className='peer sr-only'/>
        <span aria-hidden='true' className='relative h-7 w-12 shrink-0 rounded-full bg-step transition-colors peer-checked:bg-blue-600 peer-focus-visible:ring-3 peer-focus-visible:ring-blue-600/30
        after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5'/>
    </label>
)

export const Chips = ({ options, value = [], onChange, label }) => (
    <div role='group' aria-label={label} className='flex flex-wrap gap-2'>
        {options.map((option) => {
            const on = value.includes(option.value)
            return (
                <button key={option.value} type='button' aria-pressed={on}
                onClick={() => onChange(on ? value.filter((v) => v !== option.value) : [...value, option.value])}
                className={`h-9 rounded-full px-3.5 text-[13px] transition-colors ${on ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-step hover:ring-ink'}`}>
                    {option.label}
                </button>
            )
        })}
    </div>
)

const Field = ({ field, item, onChange }) => {
    const id = useId()
    const value = item[field.key]
    const change = (next) => onChange(set(item, field, next))
    if (field.type === 'custom') return field.render({ item, setItem: onChange, id })
    if (field.type === 'checkbox') return <Toggle id={id} checked={value} onChange={change}>{field.label}</Toggle>

    let control
    switch (field.type) {
        case 'textarea': control = <Grow id={id} value={value} rows={field.rows} placeholder={field.placeholder} onChange={change}/>; break
        case 'number': control = <input id={id} type='number' inputMode='decimal' className={input} value={value ?? ''} min={field.min} max={field.max} step={field.step ?? 'any'}
            placeholder={field.placeholder} onChange={(event) => change(event.target.value === '' ? undefined : Number(event.target.value))}/>; break
        case 'date': control = <input id={id} type='date' className={input} value={value ?? ''} onChange={(event) => change(event.target.value)}/>; break
        case 'select': control = (
            <select id={id} className={`${input} appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2016%2016'%3E%3Cpath%20d='M4%206l4%204%204-4'%20fill='none'%20stroke='%236e6e73'%20stroke-width='1.5'/%3E%3C/svg%3E")] bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10`}
            value={value ?? ''} onChange={(event) => change(event.target.value)}>
                {!field.keep && <option value=''>{field.placeholder ?? 'None'}</option>}
                {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
        ); break
        case 'chips': control = <Chips options={field.options} value={value} onChange={change} label={field.label}/>; break
        case 'strings': control = <Strings id={id} field={field} value={value} onChange={change}/>; break
        case 'list': control = <List field={field} value={value} onChange={change}/>; break
        case 'image': control = <ImageField id={id} field={field} value={value} item={item} onChange={change}/>; break
        default: control = <input id={id} type={field.type ?? 'text'} inputMode={field.type === 'url' ? 'url' : undefined} autoCapitalize={field.type === 'url' || field.type === 'email' || field.lowercase ? 'none' : undefined}
            className={input} value={value ?? ''} placeholder={field.placeholder} onChange={(event) => change(event.target.value)}/>
    }
    return (
        <div>
            <Label htmlFor={id} hint={field.hint}>{field.label}</Label>
            {control}
        </div>
    )
}

export const FieldList = ({ fields, item, onChange }) => (
    <div className='grid grid-cols-[minmax(0,1fr)] gap-5'>
        {fields.filter((field) => !field.hidden?.(item)).map((field) => <Field key={field.key ?? field.label} field={field} item={item} onChange={onChange}/>)}
    </div>
)
