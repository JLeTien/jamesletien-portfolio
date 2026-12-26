// A left-to-right pipeline drawn from data: `columns` are stages, each holding nodes on numbered `lane`s
// (rows), or one node that `span`s every lane. Arrows join consecutive nodes in the same lane, dashed when
// they skip a stage. Narrow screens get the same steps as a vertical list instead.

const W = 1000
const GAP = 40
const HEAD = 30
const LANE_H = 86
const LANE_GAP = 18

// Break a detail line into rows of roughly `max` characters, at word boundaries.
export const wrap = (text, max) => text.split(' ').reduce((rows, word) => {
    const last = rows[rows.length - 1]
    if (last && (last + ' ' + word).length <= max) rows[rows.length - 1] = last + ' ' + word
    else rows.push(word)
    return rows
}, [])

const FlowDiagram = ({ title, columns }) => {
    const lanes = Math.max(1, ...columns.flatMap(({ nodes }) => nodes.map((node) => (node.span ? 0 : (node.lane ?? 0) + 1))))
    const colW = (W - GAP * (columns.length - 1)) / columns.length
    const H = HEAD + lanes * LANE_H + (lanes - 1) * LANE_GAP
    const x = (c) => c * (colW + GAP)
    const y = (lane) => HEAD + lane * (LANE_H + LANE_GAP)
    const box = (c, node) => node.span
        ? { x: x(c), y: HEAD, w: colW, h: H - HEAD }
        : { x: x(c), y: y(node.lane ?? 0), w: colW, h: LANE_H }
    const chars = Math.floor(colW / 7)

    // Walk each lane left to right and join each node to the next one found in that lane.
    const arrows = []
    for (let lane = 0; lane < lanes; lane++) {
        let prev = null
        columns.forEach(({ nodes }, c) => {
            const node = nodes.find((n) => n.span || (n.lane ?? 0) === lane)
            if (!node) return
            if (prev && !(prev.node.span && node.span && lane > 0)) {
                const cy = prev.node.span && node.span ? HEAD + (H - HEAD) / 2 : y(lane) + LANE_H / 2
                arrows.push({ x1: x(prev.c) + colW, x2: x(c), y: cy, dashed: c - prev.c > 1 })
            }
            prev = { node, c }
        })
    }

    return (
        <figure className='min-w-0'>
            <svg viewBox={`0 0 ${W} ${H}`} role='img' aria-label={title} className='hidden h-auto w-full overflow-visible min-[900px]:block'>
                <defs>
                    <marker id='flow-arrow' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='7' markerHeight='7' orient='auto-start-reverse'>
                        <path d='M0 1 L9 5 L0 9 z' className='fill-muted'/>
                    </marker>
                </defs>

                {columns.map(({ label }, c) => (
                    <text key={label} x={x(c)} y={14} className='fill-muted text-[12px]'>{label}</text>
                ))}

                {arrows.map(({ x1, x2, y: ay, dashed }, i) => (
                    <line key={i} x1={x1 + 4} y1={ay} x2={x2 - 4} y2={ay} markerEnd='url(#flow-arrow)'
                    className='stroke-muted' strokeWidth='1.25' strokeDasharray={dashed ? '4 4' : undefined}/>
                ))}

                {columns.map(({ nodes }, c) => nodes.map((node) => {
                    const b = box(c, node)
                    const lines = wrap(node.detail ?? '', chars)
                    const top = b.y + b.h / 2 - (lines.length * 15 + 18) / 2
                    return (
                        <g key={`${c}-${node.title}`}>
                            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx='6'
                            className={node.accent ? 'fill-blue-600/8 stroke-blue-600' : 'fill-step stroke-step'} strokeWidth='1'/>
                            <text x={b.x + 14} y={top + 12} className='fill-ink text-[13px] font-medium'>{node.title}</text>
                            {lines.map((line, i) => (
                                <text key={i} x={b.x + 14} y={top + 32 + i * 15} className='fill-muted text-[11.5px]'>{line}</text>
                            ))}
                        </g>
                    )
                }))}
            </svg>

            {/* the same pipeline as a list, one stage after another */}
            <ol className='grid gap-3 text-[13px] leading-[1.4] min-[900px]:hidden'>
                {columns.map(({ label, nodes }, c) => (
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
                        {c < columns.length - 1 && <p aria-hidden='true' className='mt-3 text-center text-muted'>↓</p>}
                    </li>
                ))}
            </ol>

            {title && <figcaption className='mt-3 text-[13px] text-muted'>{title}</figcaption>}
        </figure>
    )
}

export default FlowDiagram
