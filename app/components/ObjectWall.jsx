import { objects } from '@/app/data/home'
import ObjectTile from './ObjectTile'

// Deal tiles across columns left to right, keeping their original order for the arrival animation.
const toColumns = (count) => {
    const columns = Array.from({ length: count }, () => [])
    objects.forEach((tile, index) => columns[index % count].push({ tile, index }))
    return columns
}

// Columns get different widths and starting heights so the wall feels hung by hand.
// Phones get a single column, sized by each tile's `mobile` settings instead.
const wide = [{ grow: 520, offset: 0 }, { grow: 400, offset: 72 }, { grow: 400, offset: 120 }]
const narrow = [{ grow: 1, offset: 0 }]

const Columns = ({ layout, phone, className }) => (
    <div className={`items-start gap-[clamp(10px,1.4vw,22px)] ${className}`}>
        {toColumns(layout.length).map((column, i) => (
            <div key={i} className={`flex min-w-0 flex-col ${phone ? 'gap-16' : 'gap-[clamp(56px,6.5vw,112px)]'}`}
            style={{ flex: `${layout[i].grow} 1 0`, marginTop: layout[i].offset }}>
                {column.map(({ tile, index }) => <ObjectTile key={index} tile={phone && tile.mobile ? { ...tile, ...tile.mobile } : tile} index={index}/>)}
            </div>
        ))}
    </div>
)

const ObjectWall = () => {
    return (
        <section aria-label='Objects' className='overflow-x-clip px-[clamp(16px,5.5vw,88px)] min-[900px]:px-20'>
            <Columns layout={wide} className='mx-auto hidden max-w-[1620px] min-[900px]:flex min-[900px]:gap-[68px]'/>
            <Columns layout={narrow} phone className='flex min-[900px]:hidden'/>
        </section>
    )
}

export default ObjectWall
