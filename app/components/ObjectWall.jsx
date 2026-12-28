import { objects } from '@/app/data/home'
import { getFilms } from '@/app/data/getFilms'
import Stars from './Stars'
import ObjectTile from './ObjectTile'

// The films tile is the poster of my latest Letterboxd watch, with the few before it fanning out behind on hover.
// It comes from the feed, so it changes whenever I log a film; with nothing logged there's no tile.
const filmsTile = ([latest, ...earlier]) => latest && {
    href: '/films', image: latest.poster, spread: earlier.map((film) => film.poster).filter(Boolean).slice(0, 3), ratio: 1.5,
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
const wide = [{ grow: 520, offset: 0 }, { grow: 400, offset: 72 }, { grow: 400, offset: 120 }]

const Columns = ({ objects, layout, className }) => (
    <div className={`items-start gap-[clamp(10px,1.4vw,22px)] ${className}`}>
        {toColumns(objects, layout.length).map((column, i) => (
            <div key={i} className='flex min-w-0 flex-col gap-[clamp(56px,6.5vw,112px)]'
            style={{ flex: `${layout[i].grow} 1 0`, marginTop: layout[i].offset }}>
                {column.map(({ tile, index }) => <ObjectTile key={index} tile={tile} index={index}/>)}
            </div>
        ))}
    </div>
)

// Phones get one line down the middle, each tile at its `mobile` width. A tall, narrow tile (a book, a poster) next to
// another one shares its row, the two side by side, the pair a little narrower than the screen so it lines up with the rest.
const tall = (tile) => tile.ratio >= 1.4
const toRows = (objects) => {
    const rows = []
    for (let i = 0; i < objects.length; i++) {
        const pair = tall(objects[i]) && objects[i + 1] && tall(objects[i + 1])
        rows.push(pair ? [{ tile: objects[i], index: i }, { tile: objects[i + 1], index: i + 1 }] : [{ tile: objects[i], index: i }])
        if (pair) i++
    }
    return rows
}

const Line = ({ objects, className }) => (
    <div className={`flex-col gap-16 ${className}`}>
        {toRows(objects).map((row) => row.length === 1
            ? <ObjectTile key={row[0].index} tile={{ ...row[0].tile, ...row[0].tile.mobile, align: 'center' }} index={row[0].index}/>
            : <div key={row[0].index} className='mx-auto flex w-[90%] items-start gap-[clamp(12px,5vw,24px)]'>
                {row.map(({ tile, index }) => (
                    <div key={index} className='min-w-0 flex-1'>
                        <ObjectTile tile={{ ...tile, ...tile.mobile, width: 1, align: 'center' }} index={index}/>
                    </div>
                ))}
            </div>)}
    </div>
)

const ObjectWall = async () => {
    const tiles = [...objects, filmsTile(await getFilms())].filter(Boolean)
    return (
        <section aria-label='Objects' className='overflow-x-clip px-[clamp(16px,5.5vw,88px)] min-[900px]:px-20'>
            <Columns objects={tiles} layout={wide} className='mx-auto hidden max-w-[1620px] min-[900px]:flex min-[900px]:gap-[68px]'/>
            <Line objects={tiles} className='flex min-[900px]:hidden'/>
        </section>
    )
}

export default ObjectWall
