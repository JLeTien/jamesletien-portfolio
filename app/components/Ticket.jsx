import Stars from './Stars'
import { day } from '../data/dates'

// The cut-outs either side of the tear line, which runs down the stub's right edge.
const notches = '[mask-image:radial-gradient(circle_at_24%_0,transparent_3.2cqw,black_calc(3.2cqw+0.5px)),radial-gradient(circle_at_24%_100%,transparent_3.2cqw,black_calc(3.2cqw+0.5px))] [mask-composite:intersect]'

// A cinema ticket for a film I've watched: a blue stub that says "Admit one", torn along a dotted line, and the
// ticket itself with the day I watched it, the title, and my rating (plus a heart if I liked it, and if it was a rewatch).
// Its text is sized by its own width, so it reads the same at any tile size.
const Ticket = ({ title, year, watched, rating, liked, rewatch }) => (
    <span aria-hidden='true' className='block w-full [container-type:inline-size]'>
        <span className={`flex aspect-[2.1/1] overflow-hidden rounded-[2.5cqw] bg-[#f4efe4] text-ink ${notches}`}>
            <span className='grid w-[24%] shrink-0 place-items-center bg-blue-600 text-white'>
                <span className='rotate-180 text-[4.2cqw] leading-none font-semibold tracking-[0.14em] uppercase [writing-mode:vertical-rl]'>Admit one</span>
            </span>
            <span className='flex min-w-0 flex-1 flex-col justify-between border-l-[0.6cqw] border-dotted border-ink/30 px-[5.5cqw] py-[4.5cqw]'>
                <span className='flex justify-between gap-[3cqw] text-[4.2cqw] leading-none font-medium tracking-[0.14em] text-muted uppercase'>
                    {watched && <span>{day(watched)}</span>}
                    {rewatch && <span>Rewatch</span>}
                </span>
                <span className='line-clamp-2 text-[7.6cqw] leading-[1.05] font-semibold tracking-[-0.02em]'>
                    {title} <span className='font-normal text-muted'>{year}</span>
                </span>
                <span className='flex items-center gap-[2.5cqw] text-[5.4cqw] leading-none'>
                    {rating != null && <Stars rating={rating}/>}
                    {liked && <span className='text-orange-600'>♥</span>}
                </span>
            </span>
        </span>
    </span>
)

export default Ticket
