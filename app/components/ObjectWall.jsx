import { objects } from '@/app/data/home'
import { getFilms } from '@/app/data/getFilms'
import Stars from './Stars'
import ObjectTile from './ObjectTile'

// The films tile is the poster of my latest Letterboxd watch, with the few before it fanning out behind on hover.
// It comes from the feed, so it changes whenever I log a film; with nothing logged there's no tile.
const filmsTile = ([latest, ...earlier]) => latest && {
    href: '/films', image: latest.poster, spread: earlier.map((film) => film.poster).filter(Boolean).slice(0, 3), ratio: 1.5,
    width: 0.5, align: 'right', nudge: 0.08, rise: 3.3, column: 2, object: latest.title,
    detail: <>{latest.year}{latest.rating != null && <>, <Stars rating={latest.rating} className='align-[-0.15em]'/></>}</>,
    section: 'Films', note: 'latest watch', mobile: { width: 0.46, order: 6 },
}

// On desktop each tile sits in the column its `column` sets (0 to 2), so the wall can be arranged by hand;
// a tile without one is dealt in turn. Down a column, tiles come in `stack` order (by default, their place in the
// list). Tiles keep their original order for the arrival animation.
const toColumns = (objects, count) => {
    const columns = Array.from({ length: count }, () => [])
    objects.forEach((tile, index) => columns[count > 1 && tile.column != null ? tile.column % count : index % count].push({ tile, index }))
    for (const column of columns) column.sort((a, b) => (a.tile.stack ?? a.index) - (b.tile.stack ?? b.index))
    return columns
}

// Columns get different widths and starting heights so the wall feels hung by hand.
const wide = [{ grow: 520, offset: 0 }, { grow: 400, offset: 72 }, { grow: 400, offset: 120 }]

// How wide each tile's picture shows, so the browser fetches it at about that size rather than the largest there is:
// on desktop, its column's share of the wall times the tile's width (the wall stops growing at 1620px, about 1340px of
// pictures on screen, at 90% zoom); on phones, its width in the line, or its share of a pair. A tile's desktop and phone
// copies get the same list, so they ask for the same file.
const sizesFor = (tiles) => {
    const desktop = [], phone = []
    const total = layout => layout.reduce((sum, column) => sum + column.grow, 0)
    toColumns(tiles, wide.length).forEach((column, i) => {
        for (const { tile, index } of column) desktop[index] = (wide[i].grow / total(wide)) * (tile.width ?? 1)
    })
    for (const row of toRows(tiles)) {
        const pair = row.reduce((sum, { tile }) => sum + (tile.width ?? 1), 0)
        for (const { tile, index } of row) phone[index] = row.length === 1 ? 0.92 * (tile.width ?? 1) : 0.83 * (tile.width ?? 1) / pair
    }
    return tiles.map((_, i) => `(min-width: 1800px) ${Math.ceil(1340 * desktop[i])}px, (min-width: 900px) ${Math.ceil(100 * desktop[i])}vw, ${Math.ceil(100 * phone[i])}vw`)
}

const Columns = ({ objects, layout, sizes, className }) => (
    <div className={`items-start gap-[clamp(10px,1.4vw,22px)] ${className}`}>
        {toColumns(objects, layout.length).map((column, i) => (
            <div key={i} className='flex min-w-0 flex-col gap-(--wall-gap) [--wall-gap:clamp(56px,6.5vw,112px)]'
            style={{ flex: `${layout[i].grow} 1 0`, marginTop: layout[i].offset }}>
                {column.map(({ tile, index }) => <ObjectTile key={index} tile={tile} index={index} sizes={sizes[index]}/>)}
            </div>
        ))}
    </div>
)

// Phones get one line down the middle, laid out by each tile's `mobile` settings (see home.js): tiles come in `order`,
// at their `width`, nudged off centre by `shift`; one marked `beside` shares a row with the tile after it, the two sized
// in proportion to their widths; `drop` moves a tile down (or up, when it's negative), a fraction of its row's width,
// so a pair don't sit on the same line, or a tile on its own sits closer to the one above.
const toRows = (objects) => {
    const tiles = objects.map((tile, index) => ({ tile: { ...tile, ...tile.mobile }, index }))
        .sort((a, b) => (a.tile.order ?? a.index) - (b.tile.order ?? b.index))
    const rows = []
    for (let i = 0; i < tiles.length; i++) {
        const pair = tiles[i].tile.beside && tiles[i + 1]
        rows.push(pair ? [tiles[i], tiles[i + 1]] : [tiles[i]])
        if (pair) i++
    }
    return rows
}

const Line = ({ objects, sizes, className }) => (
    <div className={`flex-col gap-16 ${className}`}>
        {toRows(objects).map((row) => row.length === 1
            ? <div key={row[0].index} style={{ transform: row[0].tile.shift ? `translateX(${row[0].tile.shift * 100}%)` : undefined, marginTop: row[0].tile.drop ? `${row[0].tile.drop * 100}%` : undefined }}>
                <ObjectTile tile={{ ...row[0].tile, align: 'center', nudge: 0, rise: 0 }} index={row[0].index} sizes={sizes[row[0].index]}/>
            </div>
            : <div key={row[0].index} className='mx-auto flex w-[90%] items-start gap-[clamp(12px,5vw,24px)]'>
                {row.map(({ tile, index }) => (
                    <div key={index} className='min-w-0' style={{ flex: `${tile.width ?? 1} 1 0`, marginTop: tile.drop ? `${tile.drop * 100}%` : undefined }}>
                        <ObjectTile tile={{ ...tile, width: 1, align: 'center', nudge: 0, rise: 0 }} index={index} sizes={sizes[index]}/>
                    </div>
                ))}
            </div>)}
    </div>
)

const ObjectWall = async () => {
    const tiles = [...objects, filmsTile(await getFilms())].filter(Boolean)
    const sizes = sizesFor(tiles)
    return (
        <section aria-label='Objects' className='overflow-x-clip px-[clamp(16px,5.5vw,88px)] min-[900px]:px-20'>
            <Columns objects={tiles} layout={wide} sizes={sizes} className='mx-auto hidden max-w-[1620px] min-[900px]:flex min-[900px]:gap-[68px]'/>
            <Line objects={tiles} sizes={sizes} className='flex min-[900px]:hidden'/>
        </section>
    )
}

export default ObjectWall
