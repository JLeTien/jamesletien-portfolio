'use client'

import { useState } from 'react'

// One way of picturing how long something took ("longer than all three extended Lord of the Rings films"),
// with a small button that swaps it for the next one. The ways come worked out from the server.
const Equivalent = ({ ways }) => {
    const [shown, setShown] = useState(0)
    if (ways.length === 0) return null
    return (
        <>
            <span aria-live='polite' className='text-ink'>{ways[shown]}</span>
            {ways.length > 1 && (
                <button type='button' onClick={() => setShown((shown + 1) % ways.length)} aria-label='Another comparison'
                className='ml-[0.2em] inline-flex size-[0.9em] -translate-y-[0.06em] items-center justify-center rounded-full align-middle text-blue-600 transition-transform duration-300 hover:rotate-180 motion-reduce:transition-none'>
                    <svg viewBox='0 0 24 24' aria-hidden='true' className='size-[0.62em] fill-none stroke-current stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]'>
                        <path d='M21 12a9 9 0 1 1-2.64-6.36'/><path d='M21 3v6h-6'/>
                    </svg>
                </button>
            )}
        </>
    )
}

export default Equivalent
