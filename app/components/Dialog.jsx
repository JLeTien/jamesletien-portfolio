'use client'

import { useEffect, useRef } from 'react'

// A dialog over the page, open while `open` is true, holding `children` with a close button in its corner.
// Esc, the close button or a click on the backdrop closes it and calls `onClose`; focus goes back to whatever opened it.
// `className` sets its width.
const Dialog = ({ open, onClose, labelledBy, className = '', children }) => {
    const ref = useRef(null)
    useEffect(() => {
        const dialog = ref.current
        if (open && !dialog.open) dialog.showModal()
        if (!open && dialog.open) dialog.close()
    }, [open])

    return (
        <dialog ref={ref} onClose={onClose} aria-labelledby={labelledBy}
        // the dialog itself has no padding, so a click that lands on it rather than its contents is on the backdrop
        onClick={(event) => event.target === event.currentTarget && ref.current.close()}
        className={`m-auto max-h-[calc(100dvh-32px)] overflow-y-auto overscroll-contain rounded-2xl bg-white p-0 text-ink shadow-[0_24px_80px_rgb(0_0_0/0.18)]
        backdrop:bg-black/25 backdrop:backdrop-blur-[2px] open:animate-dialog-in motion-reduce:open:animate-none ${className}`}>
            {open && (
                <>
                    {/* white behind the cross, so it stays clear over a photo */}
                    <button type='button' aria-label='Close' onClick={() => ref.current.close()}
                    className='absolute top-4 right-4 z-10 grid size-9 place-items-center rounded-full bg-white/85 text-muted backdrop-blur-sm transition-colors hover:bg-step hover:text-ink focus-visible:bg-step focus-visible:text-ink focus-visible:outline-none'>
                        <svg viewBox='0 0 16 16' aria-hidden='true' className='size-4'>
                            <path d='M3.5 3.5l9 9m0-9l-9 9' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round'/>
                        </svg>
                    </button>
                    {children}
                </>
            )}
        </dialog>
    )
}

export default Dialog
