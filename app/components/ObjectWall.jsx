import { objects } from '@/app/data/home'
import { getFilms } from '@/app/data/getFilms'
import Stars from './Stars'
import ObjectTile from './ObjectTile'

// The films tile is the poster of my latest Letterboxd watch, with its cinema ticket popping up from behind on hover,
// and a drink and a bucket of popcorn sliding out either side.
// It comes from the feed, so it changes whenever I log a film; with nothing logged there's no tile.
const filmsTile = ([latest]) => latest && {
    href: '/films', image: latest.poster, ratio: 1.5,
    ticket: { title: latest.title, year: latest.year, watched: latest.watched, rating: latest.rating, liked: latest.liked, rewatch: latest.rewatch },
    snacks: true,
    width: 0.38, column: 2, object: latest.title,
    detail: <>{latest.year}{latest.rating != null && <>, <Stars rating={latest.rating} className='align-[-0.15em]'/></>}</>,
    section: 'Films', note: 'latest watch', mobile: { width: 0.46, align: 'left' },
}

// On desktop each tile sits in the column its `column` sets (0 to 2), so the wall can be arranged by hand;
// a tile without one is dealt in turn. Tiles keep their original order for the arrival animation.
const toColumns = (objects, count) => {
    const columns = Array.from({ length: count }, () => [])
    objects.forEach((tile, index) => columns[count > 1 && tile.column != null ? tile.column % count : index % count].push({ tile, index }))
    return columns
}

// Columns get different widths and starting heights so the wall feels hung by hand.
// Phones get a single column, sized by each tile's `mobile` settings instead.
const wide = [{ grow: 520, offset: 0 }, { grow: 400, offset: 72 }, { grow: 400, offset: 120 }]
const narrow = [{ grow: 1, offset: 0 }]

const Columns = ({ objects, layout, phone, className }) => (
    <div className={`items-start gap-[clamp(10px,1.4vw,22px)] ${className}`}>
        {toColumns(objects, layout.length).map((column, i) => (
            <div key={i} className={`flex min-w-0 flex-col ${phone ? 'gap-16' : 'gap-[clamp(56px,6.5vw,112px)]'}`}
            style={{ flex: `${layout[i].grow} 1 0`, marginTop: layout[i].offset }}>
                {column.map(({ tile, index }) => <ObjectTile key={index} tile={phone && tile.mobile ? { ...tile, ...tile.mobile } : tile} index={index}/>)}
            </div>
        ))}
    </div>
)

const ObjectWall = async () => {
    const tiles = [...objects, filmsTile(await getFilms())].filter(Boolean)
    return (
        <section aria-label='Objects' className='overflow-x-clip px-[clamp(16px,5.5vw,88px)] min-[900px]:px-20'>
            <Columns objects={tiles} layout={wide} className='mx-auto hidden max-w-[1620px] min-[900px]:flex min-[900px]:gap-[68px]'/>
            <Columns objects={tiles} layout={narrow} phone className='flex min-[900px]:hidden'/>
        </section>
    )
}

export default ObjectWall
