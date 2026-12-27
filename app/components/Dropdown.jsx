'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

// A small menu in the site's style, in place of the browser's own: "Sort by Date watched ⌄" opens a card of choices
// under it, the chosen one ticked. `options` are { key, label }; `value` is the chosen key; `label` sits before it.
// `align='right'` lines the card up with the button's right edge, except on phones, where the menu sits at the left.
// Works as a listbox: click or press Enter, Space or an arrow key on it to open; arrows, Home and End move, Enter or
// Space picks, Escape or Tab (or a click anywhere else) closes; typing a letter jumps to the next choice starting with it.
const Dropdown = ({ label, options, value, onChange, align = 'right', className = '' }) => {
    const [open, setOpen] = useState(false)
    const [active, setActive] = useState(0)  // the choice the keys are on while it's open
    const button = useRef(null)
    const list = useRef(null)
    const id = useId()
    const chosen = Math.max(0, options.findIndex((option) => option.key === value))

    const show = (at = chosen) => { setActive(at); setOpen(true) }
    const close = (focus = true) => { setOpen(false); if (focus) button.current?.focus() }
    const pick = (i) => { onChange(options[i].key); close() }

    // once open, the keys work in the list; a click anywhere outside closes it
    useEffect(() => {
        if (!open) return
        list.current?.focus()
        const away = (event) => { if (!list.current?.contains(event.target) && !button.current?.contains(event.target)) close(false) }
        document.addEventListener('pointerdown', away)
        return () => document.removeEventListener('pointerdown', away)
    }, [open])

    const onButtonKey = (event) => {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) { event.preventDefault(); show() }
    }
    const onListKey = (event) => {
        const last = options.length - 1
        const keys = {
            ArrowDown: () => setActive((i) => Math.min(last, i + 1)),
            ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
            Home: () => setActive(0),
            End: () => setActive(last),
            Enter: () => pick(active),
            ' ': () => pick(active),
            Escape: () => close(),
            Tab: () => close(false),
        }
        if (keys[event.key]) {
            if (event.key !== 'Tab') event.preventDefault()
            return keys[event.key]()
        }
        if (event.key.length === 1) {
            const letter = event.key.toLowerCase()
            const after = [...options.slice(active + 1), ...options.slice(0, active + 1)]
            const next = after.find((option) => option.label.toLowerCase().startsWith(letter))
            if (next) setActive(options.indexOf(next))
        }
    }

    return (
        <div className={`relative flex items-center gap-2 text-[13px] leading-[1.4] text-muted ${className}`}>
            <span id={`${id}-label`}>{label}</span>
            <button ref={button} type='button' aria-haspopup='listbox' aria-expanded={open} aria-controls={`${id}-list`}
            aria-labelledby={`${id}-label ${id}-button`} id={`${id}-button`}
            onClick={() => (open ? close() : show())} onKeyDown={onButtonKey}
            className='flex cursor-pointer items-center gap-1 rounded-sm py-1 text-ink outline-none focus-visible:ring-2 focus-visible:ring-blue-600'>
                {options[chosen]?.label}
                <ChevronDown size={14} strokeWidth={1.75} aria-hidden='true' className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}/>
            </button>

            {/* the choices, on a card that drops in under the button */}
            <ul ref={list} id={`${id}-list`} role='listbox' tabIndex={-1} aria-labelledby={`${id}-label`}
            aria-activedescendant={open ? `${id}-${active}` : undefined} onKeyDown={onListKey}
            className={`absolute top-full z-30 mt-1.5 min-w-[11rem] origin-top rounded-xl bg-white p-1 text-ink shadow-[0_12px_32px_rgb(0_0_0/0.12),0_0_0_1px_rgb(0_0_0/0.04)] outline-none
            transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none ${align === 'right' ? 'left-0 sm:right-0 sm:left-auto' : 'left-0'}
            ${open ? 'scale-100 opacity-100' : 'pointer-events-none invisible scale-95 opacity-0'}`}>
                {options.map((option, i) => (
                    <li key={option.key} id={`${id}-${i}`} role='option' aria-selected={i === chosen}
                    onPointerEnter={() => setActive(i)} onClick={() => pick(i)}
                    className={`flex cursor-pointer items-center justify-between gap-6 rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors ${i === active ? 'bg-step' : ''}`}>
                        {option.label}
                        <Check size={14} strokeWidth={2} aria-hidden='true' className={`text-blue-600 ${i === chosen ? '' : 'invisible'}`}/>
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default Dropdown
