// Cinema snacks for the films tile, drawn flat in the ticket's colours (Ticket.jsx): cream, the site's blue and the
// orange of its heart. They're tucked behind the poster and slide out either side on hover (see ObjectTile.jsx).

const cream = '#f4efe4'

// A striped bucket heaped with popcorn, drawn 100 wide by 130 tall.
// The bucket narrows from its rim (x 10 to 90) to its foot (x 20 to 80); its stripes narrow with it.
const rim = { top: 44, left: 10, right: 90 }
const foot = { bottom: 128, left: 20, right: 80 }
const stripes = 7
const at = (edge, i) => edge.left + ((edge.right - edge.left) * i) / stripes
const stripe = (i) => `${at(rim, i)},${rim.top} ${at(rim, i + 1)},${rim.top} ${at(foot, i + 1)},${foot.bottom} ${at(foot, i)},${foot.bottom}`

// Each piece is a few overlapping puffs; [x, y, size], placed by hand so the heap is fuller in the middle.
const kernels = [
    [16, 40, 7], [27, 36, 8], [39, 31, 9], [52, 28, 9], [64, 31, 9], [76, 35, 8], [86, 40, 7],
    [22, 28, 7], [34, 22, 8], [47, 17, 8], [59, 19, 8], [71, 24, 8], [81, 29, 7],
    [41, 9, 7], [55, 8, 7], [28, 14, 6], [67, 13, 6],
]

export const Popcorn = ({ className = '' }) => (
    <svg viewBox='0 0 100 130' aria-hidden='true' className={className}>
        {kernels.map(([x, y, r]) => (
            <g key={`${x}-${y}`}>
                <circle cx={x - r * 0.45} cy={y + r * 0.2} r={r * 0.62} fill={cream}/>
                <circle cx={x + r * 0.45} cy={y + r * 0.15} r={r * 0.58} fill={cream}/>
                <circle cx={x} cy={y - r * 0.3} r={r * 0.66} fill='#fffaf0'/>
                {/* a buttery fleck where the puffs meet */}
                <circle cx={x + r * 0.15} cy={y + r * 0.3} r={r * 0.22} fill='#f2c46d'/>
            </g>
        ))}
        {Array.from({ length: stripes }, (_, i) => (
            <polygon key={i} points={stripe(i)} className={i % 2 ? '' : 'fill-blue-600'} fill={i % 2 ? cream : undefined}/>
        ))}
        {/* shade down the right side, for some roundness */}
        <polygon points={`${at(rim, 5)},${rim.top} ${rim.right},${rim.top} ${foot.right},${foot.bottom} ${at(foot, 5)},${foot.bottom}`} fill='#000' opacity='0.08'/>
        {/* the rolled rim */}
        <rect x={rim.left - 3} y={rim.top - 4} width={rim.right - rim.left + 6} height='7' rx='3.5' fill={cream}/>
        <rect x={rim.left - 3} y={rim.top + 1} width={rim.right - rim.left + 6} height='2' fill='#000' opacity='0.07'/>
    </svg>
)

// A soft drink with its lid on and a straw, drawn 80 wide by 130 tall.
export const Drink = ({ className = '' }) => (
    <svg viewBox='0 0 80 130' aria-hidden='true' className={className}>
        {/* the straw, leaning a little, with a bend near the top */}
        <path d='M43 36 L48 9 L58 2' fill='none' stroke='#ea580c' strokeWidth='5' strokeLinecap='round' strokeLinejoin='round'/>
        {/* the cup, narrowing to its foot */}
        <polygon points='9,40 71,40 63,128 17,128' className='fill-blue-600'/>
        {/* a cream band round its middle, with an orange stripe through it */}
        <polygon points='11.7,70 68.3,70 66.2,94 13.8,94' fill={cream}/>
        <polygon points='12.6,80 67.4,80 67,84.5 13,84.5' fill='#ea580c'/>
        {/* shade down the right side */}
        <polygon points='56,40 71,40 63,128 52,128' fill='#000' opacity='0.08'/>
        {/* the lid: a domed top on a lip that's a little wider than the cup */}
        <path d='M14 34 Q40 22 66 34 Z' fill={cream}/>
        <rect x='5' y='33' width='70' height='8' rx='4' fill={cream}/>
        <rect x='5' y='39' width='70' height='2' fill='#000' opacity='0.07'/>
    </svg>
)
