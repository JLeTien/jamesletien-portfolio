'use client'

import Image from 'next/image'
import Dialog from './Dialog'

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
const BookDetails = ({ book, genres, onClose }) => {
    const genreLabels = book?.genres?.map((key) => genres.find((genre) => genre.key === key)?.label ?? key).join(', ')

    return (
        <Dialog open={!!book} onClose={onClose} labelledBy='book-details-title' className='w-[min(880px,calc(100vw-32px))]'>
            {book && (
                <div className='grid gap-8 p-6 sm:p-10 min-[720px]:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] min-[720px]:gap-12'>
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
        </Dialog>
    )
}

export default BookDetails
