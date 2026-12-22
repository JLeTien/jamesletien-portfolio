import { memo } from 'react'
import { floors } from '../../data/architecture'
import { Box, Flat, INK, Patterns, points, project } from './iso'

// The site as an architect's exploded axonometric: a block of ground cut from the forest, a rock ledge with the
// falls pouring off its front, and a house of stacked cantilevered terraces on top. Each level is its own group,
// in the same order as `floors`. Scrolling sets three things on the stage:
//   --explode  0 → 1 lifts the levels apart (GAP apart, top level furthest), fades the glass, rock and trees,
//              and brings in the room plans and their labels
//   --dim-k    0 → 1 fades level k, so the level being looked at isn't hidden by the ones above it
//   data-level which level is being looked at (the antenna glows on the roof)
// Each level's group carries data-k, so a tap on the drawing can tell which level it landed on.
// Rooms are drawn as plans cut just above the floor: tall walls at the back, low ones at the front, so you can
// see in. Each has a colour and number, like the programme key on an architect's drawing.

export const GAP = 170

export const programme = {
    edge: { n: '01', colour: '#f2c14e' },
    pages: { n: '02', colour: '#ec8f78' },
    desk: { n: '03', colour: '#e9b25a' },
    darkroom: { n: '04', colour: '#d4675c' },
    mailroom: { n: '05', colour: '#62ad9f' },
    archive: { n: '06', colour: '#7399d0' },
    vault: { n: '07', colour: '#9a86c6' },
    foundations: { n: '08', colour: '#8ea2ab' },
}

const byId = Object.fromEntries(floors.flatMap((floor) => floor.rooms.map((room) => [room.id, room])))
const chimney = { x: -10, y: 90, w: 60, d: 60 }
const G = -130   // the ground: the top of the site block, where the falls land

// Each level: its slab (or the rock, or the site), its rooms, and what covers them before the drawing comes apart.
const levels = [
    { slab: { x: 20, y: 10, z: 132, w: 280, d: 220, h: 12 }, chimneyTop: 196, rooms: { edge: { x: 70, y: 30, w: 210, d: 180 } } },
    { slab: { x: 30, y: 0, z: 88, w: 370, d: 250, h: 12 }, chimneyTop: 132, rooms: { pages: { x: 60, y: 20, w: 240, d: 180 } }, glass: { x: 60, y: 20, z: 100, w: 240, d: 180, h: 32 } },
    { slab: { x: -20, y: -10, z: 44, w: 380, d: 370, h: 14 }, chimneyTop: 88, rooms: { desk: { x: 40, y: 20, w: 280, d: 220 } }, glass: { x: 40, y: 20, z: 58, w: 280, d: 220, h: 30 } },
    { slab: { x: 0, y: 0, z: 0, w: 340, d: 270, h: 6 }, chimneyTop: 44, rooms: { darkroom: { x: 30, y: 30, w: 145, d: 210 }, mailroom: { x: 185, y: 30, w: 145, d: 210 } }, recess: { x: 20, y: 20, z: 6, w: 320, d: 240, h: 38 } },
    { rock: { x: -60, y: -60, z: G, w: 480, d: 360, h: -G }, rooms: { archive: { x: 0, y: 40, w: 170, d: 210 }, vault: { x: 190, y: 40, w: 190, d: 210 } }, floor: 0 },
    { site: { x: -300, y: -260, z: G - 90, w: 1000, d: 900, h: 90 }, rooms: { foundations: { x: 20, y: 0, w: 360, d: 260 } }, floor: G },
]
const floorOf = (level) => level.floor ?? level.slab.z + level.slab.h
const lift = (k) => GAP * (levels.length - 1 - k)

// ——— camera framing: where things land on the page ———

const bounds = (corners, dy = 0) => {
    const flat = corners.map(([x, y, z]) => project(x, y, z))
    const xs = flat.map(([x]) => x), ys = flat.map(([, y]) => y - dy)
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}
const cube = ({ x, y, w, d }, z0, z1) => [x, x + w].flatMap((cx) => [y, y + d].flatMap((cy) => [[cx, cy, z0], [cx, cy, z1]]))
const union = (boxes) => {
    const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y))
    return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y }
}

const levelBox = (level, k) => {
    const z = floorOf(level)
    const corners = Object.values(level.rooms).flatMap((r) => cube(r, z, z + 30))
    if (level.slab) corners.push(...cube(level.slab, level.slab.z, z))
    if (level.chimneyTop === 196) corners.push([20, 120, 268])
    corners.push(...Object.values(level.rooms).map((r) => [r.x + r.w / 2 + 90, r.y + r.d / 2 - 90, z + 100]))
    return bounds(corners, lift(k))
}

export const shots = {
    wide: bounds([...cube(levels[5].site, (G - 90), G), [20, 120, 268], [-300, -260, -60], [700, -260, -60]]),
    overview: union(levels.map(levelBox)),
    levels: levels.map(levelBox),
}

// ——— trees, scattered by a seeded random number generator so they come out the same every time ———

const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const greens = ['#b6c98f', '#a3bd85', '#c3d19c', '#9cb87e', '#b7cc8a', '#d8c27a']
const trees = (() => {
    const r = seeded(19)
    const out = []
    for (let tries = 0; out.length < 46 && tries < 2000; tries++) {
        const x = -280 + r() * 960, y = -240 + r() * 860
        if (x > -100 && x < 460 && y > -100 && y < 340) continue          // the rock and house
        if (x > 80 && x < 420 && y > 280) continue                        // the pool and stream
        if (out.some((t) => Math.hypot(t.x - x, t.y - y) < 70)) continue
        const crown = 26 + r() * 22
        out.push({ x: Math.round(x), y: Math.round(y), trunk: Math.round(50 + r() * 70), r: Math.round(crown), fill: greens[Math.floor(r() * greens.length)], turn: Math.round(r() * 360) })
    }
    return out.sort((a, b) => a.x + a.y - (b.x + b.y))
})()
const behind = trees.filter((t) => t.x + t.y < 380)
const before = trees.filter((t) => t.x + t.y >= 380)

const Tree = ({ t }) => {
    const [gx, gy] = project(t.x, t.y, G)
    const [cx, cy] = project(t.x, t.y, G + t.trunk)
    return (
        <g>
            <ellipse cx={gx + 10} cy={gy + 3} rx={t.r * 0.95} ry={t.r * 0.48} fill={INK} fillOpacity='0.08'/>
            <line x1={gx} y1={gy} x2={cx} y2={cy} stroke={INK} strokeWidth='1.2'/>
            <circle cx={cx} cy={cy} r={t.r} fill={t.fill} fillOpacity='0.9' stroke={INK} strokeWidth='0.8'/>
            <circle cx={cx - t.r * 0.32} cy={cy - t.r * 0.32} r={t.r * 0.45} fill='#ffffff' fillOpacity='0.25'/>
            <g transform={`rotate(${t.turn} ${cx} ${cy})`} stroke={INK} strokeOpacity='0.45' strokeWidth='0.7'>
                <line x1={cx} y1={cy} x2={cx + t.r * 0.6} y2={cy - t.r * 0.2}/>
                <line x1={cx} y1={cy} x2={cx - t.r * 0.5} y2={cy - t.r * 0.35}/>
                <line x1={cx} y1={cy} x2={cx + t.r * 0.1} y2={cy + t.r * 0.6}/>
            </g>
        </g>
    )
}

// ——— inside the rooms ———

const T = 5   // wall thickness

const Lines = ({ x, y, z, w, rows }) => rows.map((dz) => {
    const [a, b] = [project(x, y, z + dz), project(x + w, y, z + dz)]
    return <line key={dz} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth='0.6'/>
})

const Lamp = ({ x, y, z, colour }) => {
    const [cx, cy] = project(x, y, z)
    return <g><circle cx={cx} cy={cy} r='14' fill={colour} fillOpacity='0.22'/><circle cx={cx} cy={cy} r='5' fill={colour} stroke={INK} strokeWidth='0.6'/></g>
}

const objects = {
    edge: () => null,
    pages: (r, z) => (
        <g>
            {Array.from({ length: 5 }, (_, i) => {
                const step = (r.w - 32) / 5
                return <Box key={i} x={r.x + 16 + i * step} y={r.y + T + 1} z={z + 6} w={step - 10} d={2} h={16} m='white' line={0.7}/>
            })}
            <Box x={r.x + r.w / 2 - 30} y={r.y + r.d * 0.5} z={z} w={60} d={16} h={7} m='wood' line={0.7}/>
        </g>
    ),
    desk: (r, z) => (
        <g>
            <Box x={r.x + 24} y={r.y + T} z={z} w={80} d={12} h={24} m='white' line={0.7}/>
            {[0, 1, 2, 3].map((i) => <Box key={i} x={r.x + 30 + i * 18} y={r.y + T + 2} z={z + 24} w={10} d={8} h={5} m='wood' line={0.5}/>)}
            <Box x={r.x + r.w * 0.42} y={r.y + r.d * 0.52} z={z} w={100} d={24} h={13} m='wood' line={0.7}/>
            <Lamp x={r.x + r.w * 0.42 + 20} y={r.y + r.d * 0.52 + 12} z={z + 16} colour='#e9b25a'/>
        </g>
    ),
    darkroom: (r, z) => (
        <g>
            <Box x={r.x + 18} y={r.y + r.d * 0.38} z={z} w={r.w - 44} d={32} h={10} m='recess' line={0.7}/>
            {[0, 1, 2].map((i) => <Box key={i} x={r.x + 28 + i * 28} y={r.y + r.d * 0.38 + 14} z={z + 10} w={18} d={2} h={14} m='white' line={0.6}/>)}
            <Lamp x={r.x + r.w - 30} y={r.y + 24} z={z + 40} colour='#e0574a'/>
        </g>
    ),
    mailroom: (r, z) => (
        <g>
            <Box x={r.x + 14} y={r.y + T} z={z} w={r.w - 40} d={14} h={26} m='wood' line={0.7}/>
            <Lines x={r.x + 14} y={r.y + T + 14} z={z} w={r.w - 40} rows={[9, 18]}/>
            <Box x={r.x + 26} y={r.y + r.d * 0.55} z={z} w={70} d={30} h={10} m='wood' line={0.7}/>
            {[0, 1, 2].map((i) => <Box key={i} x={r.x + 32 + i * 20} y={r.y + r.d * 0.55 + 8} z={z + 10} w={14} d={10} h={1.5} m='white' line={0.5}/>)}
        </g>
    ),
    archive: (r, z) => (
        <g>
            {[0, 1, 2, 3].map((i) => (
                <g key={i}>
                    <Box x={r.x + 16 + i * 34} y={r.y + T + 2} z={z} w={26} d={22} h={34} m='steel' line={0.7}/>
                    <Lines x={r.x + 16 + i * 34} y={r.y + T + 24} z={z} w={26} rows={[11, 22]}/>
                </g>
            ))}
        </g>
    ),
    vault: (r, z) => {
        const [dx, dy] = project(r.x + r.w - 52, r.y + T + 54, z + 20)
        return (
            <g>
                <Box x={r.x + r.w - 80} y={r.y + T + 4} z={z} w={56} d={50} h={40} m='safe' line={0.8}/>
                <circle cx={dx} cy={dy} r='10' fill='none' stroke='#ffffff' strokeWidth='1.4'/>
                <circle cx={dx} cy={dy} r='2.5' fill='#ffffff'/>
                {[0, 1, 2].map((i) => <Box key={i} x={r.x + 24 + i * 26} y={r.y + r.d * 0.6} z={z} w={20} d={14} h={4 + i * 4} m='white' line={0.6}/>)}
            </g>
        )
    },
    foundations: (r, z) => (
        <g>
            <Box x={r.x + 30} y={r.y + 60} z={z} w={130} d={90} h={1} m='blueprint' line={0.8}/>
            <g stroke='#ffffff' strokeOpacity='0.5' strokeWidth='0.6'>
                {[1, 2, 3, 4, 5].map((i) => { const [a, b] = [project(r.x + 30 + i * 21.7, r.y + 60, z + 1), project(r.x + 30 + i * 21.7, r.y + 150, z + 1)]; return <line key={`a${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}/> })}
                {[1, 2, 3].map((i) => { const [a, b] = [project(r.x + 30, r.y + 60 + i * 22.5, z + 1), project(r.x + 160, r.y + 60 + i * 22.5, z + 1)]; return <line key={`b${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}/> })}
            </g>
            {[0, 1, 2].flatMap((i) => [0, 1].map((j) => <Box key={`${i}${j}`} x={r.x + 200 + i * 48} y={r.y + 40 + j * 100} z={z} w={16} d={16} h={12} m='concrete' line={0.7}/>))}
            <Box x={r.x + 70} y={r.y + 190} z={z} w={22} d={22} h={28} m='white' line={0.7}/>
            <Lamp x={r.x + 81} y={r.y + 212} z={z + 18} colour='#3fa36b'/>
        </g>
    ),
}

const Cone = ({ x, y }) => (
    <g>
        <path d={`M${x - 6} ${y} L${x} ${y - 15} L${x + 6} ${y} Z`} fill='#f08a24' stroke={INK} strokeWidth='0.6'/>
        <path d={`M${x - 3.6} ${y - 6} L${x + 3.6} ${y - 6}`} stroke='#ffffff' strokeWidth='1.8'/>
        <rect x={x - 8} y={y - 1} width='16' height='3' rx='1' fill='#c86a12'/>
    </g>
)

const Room = ({ id, r, z }) => {
    const room = byId[id]
    const { colour } = programme[id]
    const building = room.status === 'building'
    const x1 = r.x + r.w, y1 = r.y + r.d
    const corners = [[r.x, r.y], [x1, r.y], [x1, y1], [r.x, y1]]
    const [cx, cy] = project(x1 - 14, y1 - 14, z)
    return (
        <g>
            <Flat corners={corners} z={z} fill={colour} fillOpacity='0.6' stroke={INK} strokeWidth='0.8'/>
            {building && <Flat corners={corners} z={z} fill='url(#works)'/>}
            <Box x={r.x + T} y={r.y} z={z} w={r.w - T} d={T} h={24} m='wall' line={0.7}/>
            <Box x={r.x} y={r.y} z={z} w={T} d={r.d} h={24} m='wall' line={0.7}/>
            {objects[id](r, z)}
            <Box x={x1 - T} y={r.y + T} z={z} w={T} d={r.d - T} h={5} m='wall' line={0.7}/>
            <Box x={r.x} y={y1 - T} z={z} w={r.w - T} d={T} h={5} m='wall' line={0.7}/>
            {building && <Cone x={cx} y={cy}/>}
        </g>
    )
}

// A numbered tag on a leader line, standing up from the middle of the room.
const Label = ({ id, r, z }) => {
    const room = byId[id]
    const { n, colour } = programme[id]
    const [fx, fy] = project(r.x + r.w / 2, r.y + r.d / 2, z + 2)
    const [tx, ty] = project(r.x + r.w / 2, r.y + r.d / 2, z + 86)
    return (
        <g>
            <line x1={fx} y1={fy} x2={tx} y2={ty + 9} stroke={INK} strokeWidth='0.8'/>
            <circle cx={fx} cy={fy} r='2' fill={INK}/>
            <circle cx={tx} cy={ty} r='9' fill={colour} stroke={INK} strokeWidth='0.9'/>
            <text x={tx} y={ty + 3.2} textAnchor='middle' fill={INK} className='text-[8.5px] font-semibold'>{n}</text>
            <g stroke='#f4efe4' strokeWidth='3.5' strokeLinejoin='round' paintOrder='stroke'>
                <text x={tx + 14} y={ty - 1} fill={INK} className='text-[11px] font-semibold tracking-[0.12em] uppercase'>{room.name}</text>
                <text x={tx + 14} y={ty + 10} fill='#6e6e73' className='text-[8.5px] tracking-[0.04em]'>{room.tech}</text>
            </g>
        </g>
    )
}

// Dashed lines dropping from a slab's corners to the level below, as on an exploded drawing.
const Guides = ({ box, z }) => (
    <g stroke={INK} strokeWidth='0.8' strokeDasharray='3 4' style={{ opacity: 'calc(var(--explode, 0) * 0.7)' }}>
        {[[box.x, box.y + box.d], [box.x + box.w, box.y + box.d], [box.x + box.w, box.y]].map(([x, y]) => {
            const [px, py] = project(x, y, z)
            return <line key={`${x}-${y}`} x1={px} y1={py} x2={px} y2={py + GAP}/>
        })}
    </g>
)

const outside = { opacity: 'calc(1 - var(--explode, 0))' }
const inside = { opacity: 'var(--explode, 0)' }

const Antenna = () => {
    const [bx, by] = project(20, 120, 200)
    const [tx, ty] = project(20, 120, 262)
    return (
        <g>
            <line x1={bx} y1={by} x2={tx} y2={ty} stroke={INK} strokeWidth='1.8'/>
            <line x1={bx - 12} y1={by} x2={bx} y2={by - 34} stroke={INK}/>
            <line x1={bx + 12} y1={by} x2={bx} y2={by - 34} stroke={INK}/>
            <line x1={tx - 12} y1={ty + 22} x2={tx + 12} y2={ty + 22} stroke={INK}/>
            <line x1={tx - 8} y1={ty + 38} x2={tx + 8} y2={ty + 38} stroke={INK}/>
            <circle cx={tx} cy={ty} r='4' fill='#f2c14e' stroke={INK} strokeWidth='0.8'/>
            <g fill='none' strokeWidth='1.6' strokeLinecap='round'
            className='stroke-[#2f2c28]/35 transition-colors duration-500 group-data-[level=0]/stage:stroke-[#e0a21f] group-data-[level=0]/stage:animate-pulse motion-reduce:animate-none'>
                {[10, 18, 26].map((r) => (
                    <g key={r}>
                        <path d={`M${tx - r * 0.7} ${ty - r * 0.7} A${r} ${r} 0 0 0 ${tx - r * 0.7} ${ty + r * 0.7}`}/>
                        <path d={`M${tx + r * 0.7} ${ty - r * 0.7} A${r} ${r} 0 0 1 ${tx + r * 0.7} ${ty + r * 0.7}`}/>
                    </g>
                ))}
            </g>
        </g>
    )
}

// The falls, on the front-left face of the rock (y = 300).
const fallsStrands = (() => {
    const r = seeded(61)
    return Array.from({ length: 22 }, (_, i) => {
        const x = 152 + ((i + r() * 0.8) / 22) * 176
        const dash = 40 + r() * 50
        return { x, width: 1 + r() * 3, opacity: 0.35 + r() * 0.5, dash: `${dash.toFixed(0)} ${(120 - dash).toFixed(0)}`, duration: `${(1.1 + r() * 1.1).toFixed(2)}s`, delay: `-${(r() * 2).toFixed(2)}s` }
    })
})()

const Falls = () => (
    <g>
        <polygon points={points([[150, 301, 0], [330, 301, 0], [330, 301, G], [150, 301, G]])} fill='#e8f3f5' stroke={INK} strokeWidth='0.8'/>
        {fallsStrands.map((s, i) => {
            const [ax, ay] = project(s.x, 301, -3), [bx, by] = project(s.x, 301, (G + 3))
            return <line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke='#6fa6b8' strokeWidth={s.width} strokeOpacity={s.opacity} strokeLinecap='round'
            strokeDasharray={s.dash} className='falling' style={{ animationDuration: s.duration, animationDelay: s.delay }}/>
        })}
    </g>
)

const strata = [[G, G - 14, '#a8916c'], [G - 14, G - 44, '#c4ae86'], [G - 44, G - 68, '#b39d77'], [G - 68, G - 90, '#9d917f']]
const Site = ({ site }) => {
    const x1 = site.x + site.w, y1 = site.y + site.d
    return (
        <g stroke={INK} strokeLinejoin='round'>
            {strata.map(([za, zb, fill]) => (
                <g key={za} strokeWidth='0.6'>
                    <polygon points={points([[site.x, y1, za], [x1, y1, za], [x1, y1, zb], [site.x, y1, zb]])} fill={fill}/>
                    <polygon points={points([[x1, site.y, za], [x1, y1, za], [x1, y1, zb], [x1, site.y, zb]])} fill={fill} fillOpacity='0.85'/>
                </g>
            ))}
            <polygon points={points([[site.x, y1, G], [x1, y1, G], [x1, y1, (G - 90)], [site.x, y1, (G - 90)]])} fill='url(#strata-l)' strokeWidth='1.2'/>
            <polygon points={points([[x1, site.y, G], [x1, y1, G], [x1, y1, (G - 90)], [x1, site.y, (G - 90)]])} fill='url(#strata-r)' strokeWidth='1.2'/>
            <Flat corners={[[site.x, site.y], [x1, site.y], [x1, y1], [site.x, y1]]} z={G} fill='#d5dcb6' strokeWidth='1.2'/>
        </g>
    )
}

const Water = () => {
    const [mx, my] = project(240, 312, G)
    return (
        <g>
            <Flat corners={[[110, 300], [370, 300], [392, 410], [310, 450], [302, 640], [178, 640], [172, 452], [96, 404]]} z={G} fill='#a7cdd6' stroke={INK} strokeWidth='0.8'/>
            <polygon points={points([[178, 640, G], [302, 640, G], [302, 640, (G - 7)], [178, 640, (G - 7)]])} fill='#8dbcc8' stroke={INK} strokeWidth='0.6'/>
            {[[150, 340, 90], [210, 380, 120], [200, 500, 60], [220, 580, 50]].map(([x, y, w]) => {
                const [a, b] = [project(x, y, G), project(x + w, y, G)]
                return <line key={`${x}${y}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke='#ffffff' strokeOpacity='0.8' strokeWidth='1.2' strokeLinecap='round'/>
            })}
            {[[86, 316, 30, 24, 14], [372, 326, 26, 20, 12], [318, 468, 20, 18, 10], [140, 470, 18, 16, 8]].map(([x, y, w, d, h]) => <Box key={`${x}${y}`} x={x} y={y} z={G} w={w} d={d} h={h} m='rock' line={0.7}/>)}
            <ellipse cx={mx} cy={my} rx='110' ry='18' fill='#ffffff' fillOpacity='0.7' filter='url(#mist)'/>
        </g>
    )
}

const Level = ({ k, children }) => (
    <g data-k={k} style={{ transform: `translateY(calc(var(--explode, 0) * ${-lift(k)}px))`, opacity: `calc(1 - 0.88 * var(--dim-${k}, 0))` }}>{children}</g>
)

const HouseLevel = ({ level, k }) => {
    const { slab } = level
    const z = floorOf(level)
    return (
        <Level k={k}>
            <Guides box={slab} z={slab.z}/>
            <Box {...slab} m='concrete' line={1.1}/>
            <Box {...chimney} z={z} h={level.chimneyTop - z} m='stone' hatch='courses' line={1}/>
            {k === 0 && <Box x={chimney.x - 4} y={chimney.y - 4} z={196} w={chimney.w + 8} d={chimney.d + 8} h={4} m='stone' line={0.8}/>}
            {k === 0 && <Antenna/>}
            <g style={inside}>{Object.entries(level.rooms).map(([id, r]) => <Room key={id} id={id} r={r} z={z}/>)}</g>
            {level.glass && <g style={outside}><Box {...level.glass} m='glass' hatch='mullions' line={1}/></g>}
            {level.recess && (
                <g style={outside}>
                    <Box {...level.recess} m='recess' line={1}/>
                    {[60, 160, 260].map((x) => <Box key={x} x={x} y={level.recess.y + level.recess.d - 12} z={level.recess.z} w={14} d={12} h={level.recess.h} m='stone' hatch='courses' line={0.8}/>)}
                    <polygon points={points([[341, 200, 10], [341, 255, 10], [341, 255, 40], [341, 200, 40]])} fill='url(#lattice)' stroke='#b5452f' strokeWidth='1'/>
                </g>
            )}
            <g style={inside}>{Object.entries(level.rooms).map(([id, r]) => <Label key={id} id={id} r={r} z={z}/>)}</g>
        </Level>
    )
}

const Scene = () => (
    <>
        <defs>
            <Patterns/>
            <pattern id='lattice' width='9' height='9' patternUnits='userSpaceOnUse' patternTransform='skewY(-30)'>
                <path d='M0 0 H9 M0 0 V9' fill='none' stroke='#b5452f' strokeWidth='1.2'/>
            </pattern>
            <filter id='mist' x='-30%' y='-150%' width='160%' height='400%'><feGaussianBlur stdDeviation='9'/></filter>
        </defs>

        <rect x='-4000' y='-4000' width='8000' height='9000' fill='#f4efe4'/>
        <rect x='-4000' y='-4000' width='8000' height='9000' fill='url(#paper)'/>

        {/* the ground, the pool and stream, the foundations, and the trees behind the rock */}
        <Level k={5}>
            <Site site={levels[5].site}/>
            <Water/>
            <g style={inside}>
                <Room id='foundations' r={levels[5].rooms.foundations} z={G}/>
                <Label id='foundations' r={levels[5].rooms.foundations} z={G}/>
            </g>
            <g style={outside}>{behind.map((t, i) => <Tree key={i} t={t}/>)}</g>
        </Level>

        {/* the rock ledge, with the falls and the cave rooms */}
        <Level k={4}>
            <Guides box={levels[4].rock} z={G}/>
            <Box {...levels[4].rock} m='rock' hatch='strata' line={1.2}/>
            <g stroke={INK} strokeOpacity='0.4' strokeWidth='0.8' fill='none'>
                {[-38, -72, -102].map((z) => {
                    const a = project(-60, 300, z), b = project(420, 300, z), c = project(420, -60, z)
                    return <polyline key={z} points={`${a[0]},${a[1]} ${b[0]},${b[1]} ${c[0]},${c[1]}`}/>
                })}
            </g>
            <Falls/>
            <g style={inside}>
                <Flat corners={[[-60, -60], [420, -60], [420, 300], [-60, 300]]} z={0} fill={INK} fillOpacity='0.18'/>
                {Object.entries(levels[4].rooms).map(([id, r]) => <Room key={id} id={id} r={r} z={0}/>)}
                {Object.entries(levels[4].rooms).map(([id, r]) => <Label key={id} id={id} r={r} z={0}/>)}
            </g>
        </Level>

        {[3, 2, 1, 0].map((k) => <HouseLevel key={k} level={levels[k]} k={k}/>)}

        {/* trees between the house and the viewer */}
        <g style={outside}>{before.map((t, i) => <Tree key={i} t={t}/>)}</g>
    </>
)

export default memo(Scene)
