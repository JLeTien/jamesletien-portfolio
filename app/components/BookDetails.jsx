'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'

export const Progress = ({ progress, className = 'mt-2' }) => {
    if (progress == null) return null
    return (
        <span role='progressbar' aria-label={`${Math.round(progress * 100)}% read`}
        aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}
        className={`block h-0.5 w-full bg-step ${className}`}>
            <span className='block h-full bg-blue-600' style={{ width: `${progress * 100}%` }}/>
        </span>
    )
}

// Where the book stands for me, in a few words.
const status = ({ read, tbr, progress }) => {
    if (typeof read === 'number') return `Finished in ${read}`
    if (read) return 'Read'
    if (tbr) return 'To be read'
    return progress == null ? 'Currently reading' : `Currently reading · ${Math.round(progress * 100)}%`
}

// What the review space says until I've written one.
const noReview = ({ read, tbr }) => read ? 'No review yet.' : tbr ? 'Not started yet.' : 'Still reading, thoughts to come.'

const Fact = ({ label, children }) => children ? (
    <>
        <dt className='text-muted'>{label}</dt>
        <dd>{children}</dd>
    </>
) : null

// A book's details and my review, in a dialog over the page. `book` is the open book, or null when it's closed.
// Esc, the close button or a click on the backdrop closes it, and focus goes back to the book that opened it.
const BookDetails = ({ book, genres, onClose }) => {
    const ref = useRef(null)
    useEffect(() => {
        const dialog = ref.current
        if (book && !dialog.open) dialog.showModal()
        if (!book && dialog.open) dialog.close()
    }, [book])

    const genreLabels = book?.genres?.map((key) => genres.find((genre) => genre.key === key)?.label ?? key).join(', ')

    return (
        <dialog ref={ref} onClose={onClose} aria-labelledby='book-details-title'
        // the dialog itself has no padding, so a click that lands on it rather than its contents is on the backdrop
        onClick={(event) => event.target === event.currentTarget && ref.current.close()}
        className='m-auto max-h-[calc(100dvh-32px)] w-[min(880px,calc(100vw-32px))] overflow-y-auto overscroll-contain rounded-2xl bg-white p-0 text-ink shadow-[0_24px_80px_rgb(0_0_0/0.18)]
        backdrop:bg-black/25 backdrop:backdrop-blur-[2px] open:animate-dialog-in motion-reduce:open:animate-none'>
            {book && (
                <div className='relative grid gap-8 p-6 sm:p-10 min-[720px]:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] min-[720px]:gap-12'>
                    <button type='button' aria-label='Close' onClick={() => ref.current.close()}
                    className='absolute top-4 right-4 grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-step hover:text-ink focus-visible:bg-step focus-visible:text-ink focus-visible:outline-none'>
                        <svg viewBox='0 0 16 16' aria-hidden='true' className='size-4'>
                            <path d='M3.5 3.5l9 9m0-9l-9 9' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round'/>
                        </svg>
                    </button>

                    <div className='w-36 self-start min-[720px]:w-full'>
                        {book.cover
                            ? <Image src={book.cover} alt='' width={book.width} height={book.height} sizes='(min-width: 720px) 272px, 144px'
                            className='h-auto w-full rounded-sm shadow-[0_10px_30px_rgb(0_0_0/0.16)]'/>
                            : <span className='block w-full rounded-sm bg-step' style={{ aspectRatio: book.width / book.height }}/>}
                    </div>

                    <div className='min-w-0'>
                        <p className='text-[13px] leading-[1.4] text-muted'>{status(book)}</p>
                        <h2 id='book-details-title' className='mt-2 pr-10 text-[clamp(1.5rem,1.1rem+1.3vw,2.25rem)] leading-[1.1] font-medium tracking-[-0.025em]'>
                            {book.title}
                        </h2>
                        <p className='mt-1.5 text-[15px] leading-[1.4] text-muted'>{book.author}</p>
                        {!book.read && !book.tbr && <Progress progress={book.progress} className='mt-5 max-w-[16rem]'/>}

                        {book.summary && <p className='mt-6 max-w-[38rem] text-[15px] leading-[1.6] whitespace-pre-line'>{book.summary}</p>}

                        <dl className='mt-8 grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 border-t border-step pt-6 text-[13px] leading-[1.45]'>
                            <Fact label='Written by'>{book.author}</Fact>
                            <Fact label='Translated by'>{book.translator}</Fact>
                            <Fact label='Publisher'>{book.publisher}</Fact>
                            <Fact label='First published'>{book.published}</Fact>
                            <Fact label='Genre'>{genreLabels}</Fact>
                        </dl>

                        <section aria-labelledby='book-details-review' className='mt-8 border-t border-step pt-6'>
                            <h3 id='book-details-review' className='text-[13px] leading-[1.4] font-medium'>How I found it</h3>
                            {book.review
                                ? <p className='mt-3 max-w-[38rem] text-[15px] leading-[1.6] whitespace-pre-line'>{book.review}</p>
                                : <p className='mt-3 text-[15px] leading-[1.6] text-muted'>{noReview(book)}</p>}
                        </section>
                    </div>
                </div>
            )}
        </dialog>
    )
}

export default BookDetails
