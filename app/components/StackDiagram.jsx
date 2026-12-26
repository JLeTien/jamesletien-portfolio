import { wrap } from './FlowDiagram'

// A top-to-bottom diagram drawn from data: `rows` are layers, labelled down the left, each holding nodes
// placed on a grid of `columns` (4 unless set): a node starts at column `col` and covers `span` of them.
// `links` lists the arrows by node title, [from, to] or [from, to, 'dashed']. Between rows an arrow drops
// straight down where the two boxes overlap and bends once halfway between them where they don't; within a
// row it runs sideways. Narrow screens get the same layers as a vertical list instead.

const W = 1000
const GUTTER = 150  // room for the row labels
const GAP = 24
const ROW_GAP = 48
const INSET = 28  // how far from a box's corner an arrow may leave or arrive

/** @param {{ title?: string, rows: { label: string, nodes: { title: string, detail?: string, col?: number, span?: number, accent?: boolean }[] }[], columns?: number, links?: string[][] }} props */
const StackDiagram = ({ title, rows, columns = 4, links = [] }) => {
    // the arrowhead's id, different for each diagram so two on one page don't share one
    const marker = `stack-arrow-${[...(title ?? '')].reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36)}`
    const colW = (W - GUTTER - GAP * (columns - 1)) / columns

    // Size every box, then stack the rows, each as tall as its tallest box.
    let top = 0
    const laid = rows.map(({ label, nodes }) => {
        const boxes = nodes.map((node) => {
            const span = node.span ?? 1
            const w = span * colW + (span - 1) * GAP
            const lines = wrap(node.detail ?? '', Math.floor(w / 7))
            return { node, lines, x: GUTTER + (node.col ?? 0) * (colW + GAP), w, h: 52 + lines.length * 15 }
        })
        const h = Math.max(64, ...boxes.map((b) => b.h))
        const row = { label, y: top, h, boxes: boxes.map((b) => ({ ...b, y: top, h })) }
        top += h + ROW_GAP
        return row
    })
    const H = top - ROW_GAP

    const at = Object.fromEntries(laid.flatMap((row, r) => row.boxes.map((b) => [b.node.title, { ...b, r }])))
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
    const cx = (b) => b.x + b.w / 2
    const arrows = (links ?? []).map(([from, to, style]) => {
        const a = at[from], b = at[to]
        if (!a || !b) return null  // a title that isn't in the diagram
        let d
        if (a.r === b.r) {
            // sideways, between neighbours in a row
            const cy = a.y + a.h / 2
            d = cx(a) < cx(b) ? `M${a.x + a.w + 4} ${cy} H${b.x - 4}` : `M${a.x - 4} ${cy} H${b.x + b.w + 4}`
        } else {
            // down: leave from the point of `a` nearest `b`, and drop straight in if that's over `b`
            const x1 = clamp(cx(b), a.x + INSET, a.x + a.w - INSET)
            const over = x1 >= b.x + INSET && x1 <= b.x + b.w - INSET
            const x2 = over ? x1 : cx(b)
            const y1 = a.y + a.h + 4, y2 = b.y - 4, mid = (a.y + a.h + b.y) / 2
            const r = Math.min(6, Math.abs(x2 - x1) / 2), dir = Math.sign(x2 - x1)
            d = x1 === x2
                ? `M${x1} ${y1} V${y2}`
                : `M${x1} ${y1} V${mid - r} Q${x1} ${mid} ${x1 + dir * r} ${mid} H${x2 - dir * r} Q${x2} ${mid} ${x2} ${mid + r} V${y2}`
        }
        return { d, dashed: style === 'dashed' }
    }).filter(Boolean)

    return (
        <figure className='min-w-0'>
            <svg viewBox={`0 0 ${W} ${H}`} role='img' aria-label={title} className='hidden h-auto w-full overflow-visible min-[900px]:block'>
                <defs>
                    <marker id={marker} viewBox='0 0 10 10' refX='9' refY='5' markerWidth='7' markerHeight='7' orient='auto-start-reverse'>
                        <path d='M0 1 L9 5 L0 9 z' className='fill-muted'/>
                    </marker>
                </defs>

                {laid.map(({ label, y }) => (
                    <text key={label} x={0} y={y + 22} className='fill-muted text-[12px]'>{label}</text>
                ))}

                {arrows.map(({ d, dashed }, i) => (
                    <path key={i} d={d} fill='none' markerEnd={`url(#${marker})`}
                    className='stroke-muted' strokeWidth='1.25' strokeDasharray={dashed ? '4 4' : undefined}/>
                ))}

                {laid.flatMap(({ boxes }) => boxes).map(({ node, lines, x, y, w, h }) => {
                    const textTop = y + h / 2 - (lines.length * 15 + 18) / 2
                    return (
                        <g key={node.title}>
                            <rect x={x} y={y} width={w} height={h} rx='6'
                            className={node.accent ? 'fill-blue-600/8 stroke-blue-600' : 'fill-step stroke-step'} strokeWidth='1'/>
                            <text x={x + 14} y={textTop + 12} className='fill-ink text-[13px] font-medium'>{node.title}</text>
                            {lines.map((line, i) => (
                                <text key={i} x={x + 14} y={textTop + 32 + i * 15} className='fill-muted text-[11.5px]'>{line}</text>
                            ))}
                        </g>
                    )
                })}
            </svg>

            {/* the same layers as a list, one under another */}
            <ol className='grid gap-3 text-[13px] leading-[1.4] min-[900px]:hidden'>
                {rows.map(({ label, nodes }, r) => (
                    <li key={label}>
                        <p className='mb-1.5 text-muted'>{label}</p>
                        <ul className='grid gap-1.5'>
                            {nodes.map((node) => (
                                <li key={node.title} className={`rounded-md px-3 py-2 ${node.accent ? 'bg-blue-600/8 ring-1 ring-blue-600' : 'bg-step'}`}>
                                    <span className='block font-medium'>{node.title}</span>
                                    {node.detail && <span className='block text-muted'>{node.detail}</span>}
                                </li>
                            ))}
                        </ul>
                        {r < rows.length - 1 && <p aria-hidden='true' className='mt-3 text-center text-muted'>↓</p>}
                    </li>
                ))}
            </ol>

            {title && <figcaption className='mt-3 text-[13px] text-muted'>{title}</figcaption>}
        </figure>
    )
}

export default StackDiagram
