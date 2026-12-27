import Image from 'next/image'
import Link from 'next/link'
import Ticket from './Ticket'
import { Drink, Popcorn } from './Snacks'

// Opening waits a beat for the bookmarks to appear; closing starts straight away.
const turn = 'transition-transform duration-[700ms] ease-in-out group-hover:delay-200 motion-reduce:transition-none'
// The pages only exist while open: shown at once on hover, hidden the instant the cover has shut.
const inside = 'opacity-0 transition-opacity duration-0 delay-[700ms] group-hover:opacity-100 group-hover:delay-0 motion-reduce:delay-0'
const ribbon = 'opacity-0 transition-opacity duration-150 delay-[700ms] group-hover:opacity-100 group-hover:duration-300 group-hover:delay-0 motion-reduce:transition-none'

// A book that opens on hover: the cover swings round its spine to show the left page on its back,
// the right page waits underneath, and the spread slides to sit centred over the closed book, each page the cover's size.
// The cover is stretched to the pages' height, and reaches a little past the spine, so no page edge peeks out from under it.
const OpeningBook = ({ cover, pages: [left, right], ribbons: [under, over] = [], ratio }) => (
    <span className={`relative block origin-bottom-left [perspective:1600px] group-hover:[transform:translateX(50%)] ${turn}`}>
        <Image src={right} alt='' width={600} height={1207} sizes='(min-width: 900px) 25vw, 50vw'
        className={`absolute top-0 left-0 h-auto w-full ${inside}`}/>

        <span className={`relative block origin-left [transform-style:preserve-3d] group-hover:[transform:rotateY(-180deg)] ${turn}`}>
            <Image src={cover} alt='' width={1200} height={Math.round(1200 * ratio)} className='-ml-[4%] w-[104%] max-w-none object-fill [backface-visibility:hidden]' style={{ aspectRatio: 1.04 / ratio }}/>
            <Image src={left} alt='' width={600} height={1207} sizes='(min-width: 900px) 25vw, 50vw'
            className={`absolute top-0 left-0 h-auto w-full [backface-visibility:hidden] [transform:rotateY(180deg)] ${inside}`}/>
        </span>

        {/* bookmarks peek out before the cover moves and leave just after it shuts. The top one starts lying
            on the other, then turns over with the cover on its own hinge (just right of the spine) onto the left page. */}
        {under &&
            <Image src={under} alt='' width={1292} height={270} sizes='(min-width: 900px) 50vw, 100vw'
            className={`absolute top-full -left-full h-auto w-[200%] max-w-none ${ribbon}`}/>}
        {over &&
            <span className={`absolute top-full left-0 block w-full [perspective:1600px] ${ribbon}`}>
                <Image src={over} alt='' width={646} height={270} sizes='(min-width: 900px) 25vw, 50vw'
                className={`h-auto w-full origin-[1.55%_50%] group-hover:[transform:rotateY(-180deg)] ${turn}`}/>
            </span>}
    </span>
)

const ObjectTile = ({ tile, index }) => {
    // the first few tiles are on screen as the page opens, so their pictures load straight away
    const loading = index < 3 ? 'eager' : undefined
    const { href, image, hoverImage, tucked, ticket, snacks, record, spread = [], shake, pages, ribbons, ratio, width = 1, align = 'center', object, detail, section, note } = tile
    return (
        <Link href={href} aria-label={`${section}, ${note}`}
        className={`group block animate-tile-in ${{ left: 'mr-auto', right: 'ml-auto' }[align] ?? 'mx-auto'} ${pages ? 'relative z-10' : ''} focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ink`}
        style={{ width: `${width * 100}%`, animationDelay: `${index * 55}ms` }}>
            <span className='block transition-transform duration-[225ms] ease-out group-hover:-translate-y-[3px] group-hover:scale-[1.025]'>
                {image && pages
                    ? <OpeningBook cover={image} pages={pages} ribbons={ribbons} ratio={ratio}/>
                    : image
                    ? <span className='relative isolate block'>
                        {/* a card hidden behind the object slides up out of it on hover */}
                        {tucked &&
                            <Image src={tucked} alt='' width={1200} height={756} sizes='(min-width: 900px) 25vw, 50vw'
                            className='absolute top-[6%] left-[8%] h-auto w-[84%] transition-transform duration-[375ms] ease-out group-hover:-translate-y-[65%] motion-reduce:transition-none'/>}

                        {/* a cinema ticket tucked behind a poster pops up out of its top on hover, tipped a little to the left,
                            its foot still tucked in; its shadow only shows once it's out. Phones' tiles sit closer, so there it's smaller and rises less. */}
                        {ticket &&
                            <span className='absolute top-[3%] left-[5%] block w-[90%] origin-bottom-left transition-[transform,filter] duration-[450ms] ease-[cubic-bezier(0.34,1.45,0.64,1)] motion-reduce:transition-none group-hover:drop-shadow-[0_6px_14px_rgb(0_0_0/0.16)] group-hover:[transform:translateY(-100%)_rotate(-5deg)] max-[899px]:w-[80%] max-[899px]:group-hover:[transform:translateY(-78%)_rotate(-5deg)]'>
                                <Ticket {...ticket}/>
                            </span>}

                        {/* cinema snacks tucked behind a poster slide out either side on hover, leaning out a little: a drink
                            to the left and a bucket of popcorn to the right, the popcorn a beat behind. Like the ticket's, their
                            shadows only show once they're out. On phones the tile sits against the screen's left edge, so there
                            the drink only peeks out. */}
                        {snacks && <>
                            <span className='absolute bottom-[2%] left-[6%] -z-10 block w-[46%] origin-bottom transition-transform duration-[450ms] ease-[cubic-bezier(0.34,1.45,0.64,1)] motion-reduce:transition-none group-hover:[transform:translateX(-82%)_rotate(-7deg)] max-[899px]:group-hover:[transform:translateX(-28%)_rotate(-7deg)]'>
                                <Drink className='block h-auto w-full transition-[filter] duration-[450ms] group-hover:drop-shadow-[0_6px_10px_rgb(0_0_0/0.12)]'/>
                            </span>
                            <span className='absolute right-[4%] bottom-[2%] -z-10 block w-[62%] origin-bottom transition-transform delay-[60ms] duration-[450ms] ease-[cubic-bezier(0.34,1.45,0.64,1)] motion-reduce:transition-none group-hover:[transform:translateX(76%)_rotate(7deg)]'>
                                <Popcorn className='block h-auto w-full transition-[filter] duration-[450ms] group-hover:drop-shadow-[0_6px_10px_rgb(0_0_0/0.12)]'/>
                            </span>
                        </>}

                        {/* a record hidden in its sleeve slides half out on hover and spins at 33⅓ rpm while it's out */}
                        {record &&
                            <span className='absolute top-[2%] left-[2%] block w-[96%] transition-transform duration-[525ms] ease-out group-hover:translate-x-1/2 motion-reduce:transition-none'>
                                <Image src={record} alt='' width={800} height={800} sizes='(min-width: 900px) 25vw, 50vw' loading={loading}
                                className='h-auto w-full animate-[spin_1.8s_linear_infinite] [animation-play-state:paused] group-hover:[animation-play-state:running] motion-reduce:animate-none'/>
                            </span>}

                        {/* books stacked behind the object, each as tall as it, fan out to the right on hover, the furthest last */}
                        {spread.map((cover, i) => (
                            <Image key={cover} src={cover} alt='' width={600} height={900} sizes='(min-width: 900px) 15vw, 30vw'
                            className='absolute bottom-0 left-0 h-full w-auto origin-bottom transition-transform duration-[375ms] ease-out motion-reduce:transition-none group-hover:[transform:translateX(calc(var(--fan)*38%))_rotate(calc(var(--fan)*6deg))]'
                            style={{ '--fan': i + 1, zIndex: -1 - i, transitionDelay: `${i * 60}ms` }}/>
                        ))}

                        <Image src={image} alt='' width={1200} height={Math.round(1200 * ratio)} loading={loading}
                        className={`relative h-auto w-full ${hoverImage ? 'transition-opacity duration-[375ms] group-hover:opacity-0' : ''} ${shake ? 'origin-bottom group-hover:animate-shake motion-reduce:animate-none' : ''}`}/>

                        {/* a second view of the object fades in on hover, filling exactly the same box as the first */}
                        {hoverImage &&
                            <Image src={hoverImage} alt='' fill sizes='(min-width: 900px) 50vw, 50vw'
                            className='object-fill opacity-0 transition-opacity duration-[375ms] group-hover:opacity-100'/>}
                    </span>
                    : <span className='block w-full rounded-sm bg-step' style={{ aspectRatio: 1 / ratio }}/>}
            </span>

            {/* caption: names the object, swaps to the section it opens on hover */}
            <span className='relative grid pt-3.5 text-[13px] leading-[1.4]'>
                <span className='col-start-1 row-start-1 transition duration-150 group-hover:-translate-y-[5px] group-hover:opacity-0'>
                    <span className='block'>{object}</span>
                    <span className='block text-muted'>{detail}</span>
                </span>
                <span aria-hidden='true' className='col-start-1 row-start-1 translate-y-[5px] opacity-0 transition duration-150 group-hover:translate-y-0 group-hover:opacity-100'>
                    <span className='block'>{section}</span>
                    <span className='block text-muted'>{note}</span>
                </span>
            </span>
        </Link>
    )
}

export default ObjectTile
