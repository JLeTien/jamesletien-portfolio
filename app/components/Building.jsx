'use client'

import { useEffect, useRef, useState } from 'react'
import { floors, journeys } from '../data/architecture'

// The site drawn as a building in cross-section, from the floor list in data/architecture.js. Tap a room to look
// inside it, or pick a journey and the lift rides from room to room, one step at a time.

const W = 640
const BX = 72, BR = 568                 // the building's outside walls
const SX = 500, SW = 52                 // the lift shaft
const RX = 88, RR = 488                 // where rooms go, left of the shaft
const ROOF = 150                        // height of the sky above the roof
const FH = 124, SLAB = 8                // a floor's inside height, and the concrete between floors
const ROOM_GAP = 12
const CAR_H = 50
const STEP_MS = 2800

// Work out where every floor and room sits.
const layout = (() => {
    const rooms = {}
    const placed = []
    let y = ROOF + SLAB
    let ground = null
    for (const floor of floors) {
        const roof = floor.level === 'R'
        const top = roof ? 12 : y
        const bottom = roof ? ROOF : y + FH
        if (floor.underground && ground == null) ground = y - SLAB
        const w = (RR - RX - ROOM_GAP * (floor.rooms.length - 1)) / floor.rooms.length
        const boxes = floor.rooms.map((room, i) => {
            const box = { x: RX + i * (w + ROOM_GAP), y: top, w, h: bottom - top }
            rooms[room.id] = { room, floor, box, car: bottom - CAR_H - 4 }
            return { room, box }
        })
        placed.push({ floor, top, bottom, boxes })
        if (!roof) y = bottom + SLAB
    }
    return { rooms, placed, ground, base: y - SLAB, H: y + 34 }
})()

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ——— the drawings inside each room ———

const Cone = ({ x, y }) => (
    <g aria-hidden='true'>
        <path d={`M${x - 7} ${y + 16} L${x} ${y} L${x + 7} ${y + 16} Z`} className='fill-amber-500'/>
        <path d={`M${x - 4.2} ${y + 9.5} L${x + 4.2} ${y + 9.5}`} className='stroke-white' strokeWidth='2'/>
        <rect x={x - 9} y={y + 15} width='18' height='3' rx='1' className='fill-amber-600'/>
    </g>
)

const Roof = ({ box, active }) => {
    const mast = box.x + 300, tip = 34
    return (
        <g aria-hidden='true'>
            <rect x={box.x + 12} y={ROOF - 52} width='164' height='28' rx='2' className='fill-ink'/>
            <text x={box.x + 94} y={ROOF - 34} textAnchor='middle' className='fill-white text-[11px] font-semibold tracking-[0.22em]'>JAMES LE TIEN</text>
            {[box.x + 36, box.x + 152].map((x) => <line key={x} x1={x} y1={ROOF - 24} x2={x} y2={ROOF} className='stroke-ink' strokeWidth='1.5'/>)}

            <line x1={mast} y1={ROOF} x2={mast} y2={tip} className='stroke-ink' strokeWidth='1.5'/>
            <line x1={mast - 14} y1={ROOF} x2={mast} y2={ROOF - 40} className='stroke-ink'/>
            <line x1={mast + 14} y1={ROOF} x2={mast} y2={ROOF - 40} className='stroke-ink'/>
            {[[60, 16], [82, 10]].map(([y, half]) => <line key={y} x1={mast - half} y1={y} x2={mast + half} y2={y} className='stroke-ink'/>)}
            <circle cx={mast} cy={tip} r='3.5' className={active ? 'fill-blue-600' : 'fill-ink'}/>
            <g className={active ? 'stroke-blue-600 animate-pulse motion-reduce:animate-none' : 'stroke-muted/50'} fill='none' strokeWidth='1.25' strokeLinecap='round'>
                {[11, 19, 27].map((r) => (
                    <g key={r}>
                        <path d={`M${mast - r * 0.7} ${tip - r * 0.7} A${r} ${r} 0 0 0 ${mast - r * 0.7} ${tip + r * 0.7}`}/>
                        <path d={`M${mast + r * 0.7} ${tip - r * 0.7} A${r} ${r} 0 0 1 ${mast + r * 0.7} ${tip + r * 0.7}`}/>
                    </g>
                ))}
            </g>
        </g>
    )
}

const Galleries = ({ box, room }) => {
    const gap = 10, n = room.frames.length
    const fw = (box.w - 24 - gap * (n - 1)) / n, fh = 40, top = box.y + 58
    return (
        <g aria-hidden='true'>
            {room.frames.map((label, i) => {
                const x = box.x + 12 + i * (fw + gap)
                return (
                    <g key={label}>
                        <path d={`M${x + fw * 0.2} ${top} L${x + fw / 2} ${top - 10} L${x + fw * 0.8} ${top}`} fill='none' className='stroke-muted' strokeWidth='0.75'/>
                        <rect x={x} y={top} width={fw} height={fh} className='fill-white stroke-ink'/>
                        <rect x={x + 5} y={top + 5} width={fw - 10} height={fh - 10} className='fill-step'/>
                        <text x={x + fw / 2} y={top + fh + 15} textAnchor='middle' className='hidden fill-muted text-[9.5px] min-[640px]:block'>{label}</text>
                    </g>
                )
            })}
        </g>
    )
}

const Desk = ({ box }) => {
    const right = box.x + box.w - 12
    const counterY = box.y + box.h - 30
    const cached = [0, 1, 3, 5, 6, 8]
    return (
        <g aria-hidden='true'>
            {Array.from({ length: 10 }, (_, i) => (
                <rect key={i} x={right - 128 + (i % 5) * 19} y={box.y + 46 + Math.floor(i / 5) * 15} width='16' height='12'
                className={cached.includes(i) ? 'fill-blue-600/25 stroke-ink' : 'fill-white stroke-ink'} strokeWidth='0.75'/>
            ))}
            <rect x={right - 156} y={counterY} width='156' height='22' className='fill-step stroke-ink'/>
            <path d={`M${right - 140} ${counterY} a7 7 0 0 1 14 0 Z`} className='fill-ink'/>
            <circle cx={right - 133} cy={counterY - 8.5} r='1.5' className='fill-ink'/>
        </g>
    )
}

const Darkroom = ({ box }) => {
    const line = box.y + 66
    return (
        <g aria-hidden='true'>
            <line x1={box.x + box.w - 52} y1={box.y} x2={box.x + box.w - 52} y2={box.y + 13} className='stroke-ink' strokeWidth='0.75'/>
            <circle cx={box.x + box.w - 52} cy={box.y + 18} r='13' className='fill-red-500/15'/>
            <circle cx={box.x + box.w - 52} cy={box.y + 18} r='5' className='fill-red-500'/>
            <line x1={box.x + 10} y1={line} x2={box.x + box.w - 10} y2={line + 2} className='stroke-ink' strokeWidth='0.75'/>
            {[0, 1, 2, 3].map((i) => {
                const x = box.x + 26 + i * 40
                return (
                    <g key={i}>
                        <rect x={x} y={line + 3} width='26' height='32' className='fill-step stroke-ink' strokeWidth='0.75' transform={`rotate(${[-3, 2, -1, 3][i]} ${x + 13} ${line})`}/>
                        <rect x={x + 11} y={line - 3} width='4' height='8' className='fill-ink'/>
                    </g>
                )
            })}
        </g>
    )
}

const Envelope = ({ x, y }) => (
    <g>
        <rect x={x} y={y} width='26' height='16' className='fill-white stroke-ink' strokeWidth='0.75'/>
        <path d={`M${x} ${y} L${x + 13} ${y + 9} L${x + 26} ${y}`} fill='none' className='stroke-ink' strokeWidth='0.75'/>
    </g>
)

const Mailroom = ({ box }) => {
    const cx = box.x + box.w - 38, cy = box.y + box.h - 40
    return (
        <g aria-hidden='true'>
            {[box.y + box.h - 52, box.y + box.h - 18].map((y) => <line key={y} x1={box.x + 12} y1={y} x2={box.x + 108} y2={y} className='stroke-ink'/>)}
            <Envelope x={box.x + 18} y={box.y + box.h - 68}/>
            <Envelope x={box.x + 50} y={box.y + box.h - 68}/>
            {[18, 46, 74].map((dx) => <Envelope key={dx} x={box.x + dx} y={box.y + box.h - 34}/>)}
            <circle cx={cx} cy={cy} r='19' className='fill-white stroke-ink'/>
            {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2
                return <line key={i} x1={cx + Math.sin(a) * 15} y1={cy - Math.cos(a) * 15} x2={cx + Math.sin(a) * 17} y2={cy - Math.cos(a) * 17} className='stroke-ink' strokeWidth='0.75'/>
            })}
            <line x1={cx} y1={cy} x2={cx + 8} y2={cy + 4} className='stroke-ink' strokeWidth='1.5' strokeLinecap='round'/>
            <line x1={cx} y1={cy} x2={cx} y2={cy - 12} className='stroke-ink' strokeLinecap='round'/>
            <circle cx={cx} cy={cy} r='1.5' className='fill-ink'/>
        </g>
    )
}

const Archive = ({ box }) => (
    <g aria-hidden='true'>
        {[0, 1, 2].map((i) => {
            const x = box.x + box.w - 12 - 3 * 38 - 2 * 6 + i * 44, y = box.y + box.h - 68
            return (
                <g key={i}>
                    <rect x={x} y={y} width='38' height='60' className='fill-step stroke-ink'/>
                    {[20, 40].map((dy) => <line key={dy} x1={x} y1={y + dy} x2={x + 38} y2={y + dy} className='stroke-ink' strokeWidth='0.75'/>)}
                    {[10, 30, 50].map((dy) => <rect key={dy} x={x + 14} y={y + dy - 1.5} width='10' height='3' rx='1' className='fill-ink'/>)}
                </g>
            )
        })}
    </g>
)

const Vault = ({ box }) => {
    const cx = box.x + box.w - 58, cy = box.y + box.h - 46
    return (
        <g aria-hidden='true'>
            {[-14, 14].map((dy) => <rect key={dy} x={cx - 38} y={cy + dy - 5} width='8' height='10' className='fill-ink'/>)}
            <circle cx={cx} cy={cy} r='32' className='fill-step stroke-ink' strokeWidth='1.5'/>
            <circle cx={cx} cy={cy} r='23' fill='none' className='stroke-ink' strokeWidth='0.75'/>
            {[0, 60, 120].map((a) => (
                <line key={a} x1={cx - 15} y1={cy} x2={cx + 15} y2={cy} className='stroke-ink' strokeWidth='2' strokeLinecap='round' transform={`rotate(${a} ${cx} ${cy})`}/>
            ))}
            <circle cx={cx} cy={cy} r='4' className='fill-ink'/>
        </g>
    )
}

const Foundations = ({ box }) => {
    const bx = box.x + box.w - 206, by = box.y + 48
    const mx = box.x + box.w - 40, my = box.y + box.h - 42
    return (
        <g aria-hidden='true'>
            <rect x={bx} y={by} width='124' height='64' className='fill-blue-600/10 stroke-blue-600/60'/>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <line key={`v${i}`} x1={bx + i * 12.4} y1={by} x2={bx + i * 12.4} y2={by + 64} className='stroke-blue-600/15'/>)}
            {[1, 2, 3, 4].map((i) => <line key={`h${i}`} x1={bx} y1={by + i * 12.8} x2={bx + 124} y2={by + i * 12.8} className='stroke-blue-600/15'/>)}
            <path d={`M${bx + 46} ${by + 56} V${by + 18} H${bx + 78} V${by + 56} M${bx + 46} ${by + 31} H${bx + 78} M${bx + 46} ${by + 44} H${bx + 78} M${bx + 62} ${by + 18} V${by + 8}`}
            fill='none' className='stroke-blue-600' strokeWidth='1.25'/>
            <circle cx={mx} cy={my} r='20' className='fill-white stroke-ink'/>
            <path d={`M${mx - 14} ${my + 6} A15 15 0 0 1 ${mx + 14} ${my + 6}`} fill='none' className='stroke-step' strokeWidth='4'/>
            <path d={`M${mx - 14} ${my + 6} A15 15 0 0 1 ${mx - 8} ${my - 9}`} fill='none' className='stroke-emerald-500' strokeWidth='4'/>
            <line x1={mx} y1={my + 2} x2={mx - 9} y2={my - 6} className='stroke-ink' strokeWidth='1.5' strokeLinecap='round'/>
            <text x={mx} y={my + 14} textAnchor='middle' className='fill-muted text-[8px] font-medium'>$</text>
        </g>
    )
}

const insides = { edge: Roof, pages: Galleries, desk: Desk, darkroom: Darkroom, mailroom: Mailroom, archive: Archive, vault: Vault, foundations: Foundations }

// Poles and braces up the outside wall, beside a floor that's still being built.
const Scaffold = ({ top, bottom }) => {
    const a = BX - 40, b = BX - 14
    const mid = (top + bottom) / 2
    return (
        <g aria-hidden='true' className='stroke-muted' strokeWidth='1'>
            <line x1={a} y1={top - SLAB} x2={a} y2={bottom + SLAB}/>
            <line x1={b} y1={top - SLAB} x2={b} y2={bottom + SLAB}/>
            {[top - 2, mid, bottom].map((y) => <line key={y} x1={a - 4} y1={y} x2={BX} y2={y}/>)}
            <line x1={a} y1={top - 2} x2={b} y2={mid}/>
            <line x1={b} y1={mid} x2={a} y2={bottom}/>
            {[top - 2, mid].map((y) => <rect key={y} x={a - 4} y={y - 4} width={BX - a + 4} height='3' className='fill-step stroke-none'/>)}
        </g>
    )
}

// ——— the building ———

const Drawing = ({ active, carTop, onPick, riding }) => {
    const { placed, ground, base, H } = layout
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className='h-auto w-full select-none' role='group' aria-label='The site drawn as a building. Each room is a button.'>
            <defs>
                <pattern id='arch-works' width='9' height='9' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'>
                    <line x1='0' y1='0' x2='0' y2='9' className='stroke-muted/20' strokeWidth='3'/>
                </pattern>
                <pattern id='arch-earth' width='14' height='14' patternUnits='userSpaceOnUse'>
                    <circle cx='3' cy='4' r='0.9' className='fill-muted/40'/>
                    <circle cx='10' cy='11' r='0.7' className='fill-muted/30'/>
                </pattern>
                <clipPath id='arch-shaft'><rect x={SX} y={ROOF - 68} width={SW} height={base - ROOF + 68}/></clipPath>
            </defs>

            {/* the ground the basement is dug into */}
            <rect x='0' y={ground} width={W} height={H - ground} className='fill-step'/>
            <rect x='0' y={ground} width={W} height={H - ground} fill='url(#arch-earth)'/>
            {Array.from({ length: 6 }, (_, i) => (
                <rect key={i} x={BX + 22 + i * ((BR - BX - 54) / 5)} y={base + SLAB} width='10' height='22' className='fill-white stroke-muted'/>
            ))}

            {/* the shell, lift machine room, floors and shaft */}
            <rect x={BX} y={ROOF} width={BR - BX} height={base + SLAB - ROOF} className='fill-white stroke-ink' strokeWidth='1.25'/>
            <rect x={SX - 8} y={ROOF - 68} width={SW + 16} height='68' className='fill-white stroke-ink' strokeWidth='1.25'/>
            {[ROOF, ...placed.slice(1).map(({ bottom }) => bottom)].map((y) => (
                <rect key={y} x={BX - 8} y={y} width={BR - BX + 16} height={SLAB} className='fill-[#d2d2d7]'/>
            ))}
            <rect x={SX} y={ROOF - 60} width={SW} height={base - ROOF + 60} className='fill-ground'/>
            {[SX + 8, SX + SW - 8].map((x) => <line key={x} x1={x} y1={ROOF - 60} x2={x} y2={base} className='stroke-step' strokeWidth='1.5'/>)}
            {placed.map(({ floor, bottom }) => (
                <rect key={floor.level} x={SX - 2} y={bottom - CAR_H - 8} width='4' height={CAR_H + 8} className='fill-[#d2d2d7]'/>
            ))}

            <line x1='0' y1={ground} x2={W} y2={ground} className='stroke-ink' strokeWidth='1.25'/>
            <text x={W - 6} y={ground - 7} textAnchor='end' className='fill-muted text-[10px] max-[639px]:text-[14px]'>Street level</text>

            {placed.map(({ floor, top, bottom, boxes }) => (
                <g key={floor.level}>
                    {!floor.underground && floor.level !== 'R' && boxes.some(({ room }) => room.status === 'building') && <Scaffold top={top} bottom={bottom}/>}
                    <text x={BR + 14} y={(floor.level === 'R' ? ROOF - 30 : (top + bottom) / 2 + 4)} className='fill-muted text-[11px] font-medium max-[639px]:text-[16px]'>{floor.level}</text>

                    {boxes.map(({ room, box }, i) => {
                        const Inside = insides[room.id]
                        const on = active === room.id
                        const building = room.status === 'building'
                        return (
                            <g key={room.id} role='button' tabIndex={0} aria-pressed={on}
                            aria-label={`${room.name}, ${floor.name}${building ? ', under construction' : ''}`}
                            onClick={() => onPick(room.id)}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(room.id) } }}
                            className='group cursor-pointer outline-none'>
                                {i > 0 && <line x1={box.x - ROOM_GAP / 2} y1={box.y} x2={box.x - ROOM_GAP / 2} y2={box.y + box.h} className='stroke-ink'/>}
                                {building && <rect x={box.x} y={box.y} width={box.w} height={box.h} fill='url(#arch-works)'/>}
                                <rect x={box.x + 1} y={box.y + 1} width={box.w - 2} height={box.h - 2} rx='3'
                                strokeDasharray={building && !on ? '4 3' : undefined}
                                className={`transition-[fill,stroke] duration-300 group-focus-visible:stroke-blue-600 ${on
                                    ? 'fill-blue-600/8 stroke-blue-600'
                                    : building ? 'fill-transparent stroke-muted/60 group-hover:fill-ink/[0.03]' : 'fill-transparent stroke-transparent group-hover:fill-ink/[0.03]'}`}
                                strokeWidth={on ? 1.5 : 1}/>
                                <Inside box={box} room={room} active={on}/>
                                <text x={box.x + 12} y={box.y + (floor.level === 'R' ? 18 : 25)} className={`text-[13px] font-medium max-[639px]:text-[22px] ${on ? 'fill-blue-600' : 'fill-ink'}`}>{room.name}</text>
                                <text x={box.x + 12} y={box.y + (floor.level === 'R' ? 32 : 40)} className='fill-muted text-[11px] max-[639px]:hidden'>{room.tech}</text>
                                {building && <Cone x={box.x + box.w - 18} y={box.y + 10}/>}
                            </g>
                        )
                    })}
                </g>
            ))}

            {/* the lift, riding the shaft on its cable */}
            <g clipPath='url(#arch-shaft)' aria-hidden='true'>
                <g style={{ transform: `translateY(${carTop}px)` }} className='transition-transform duration-[1100ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none'>
                    <line x1={SX + SW / 2} y1={-1200} x2={SX + SW / 2} y2={0} className='stroke-muted' strokeWidth='1'/>
                    <rect x={SX + 7} y={0} width={SW - 14} height={CAR_H} rx='2' className='fill-ink'/>
                    <rect x={SX + 12} y={7} width={SW - 24} height={16} rx='1' className={riding ? 'fill-blue-600' : 'fill-[#d2d2d7]'}/>
                    <line x1={SX + SW / 2} y1={27} x2={SX + SW / 2} y2={CAR_H - 3} className='stroke-white/30'/>
                </g>
            </g>
        </svg>
    )
}

// ——— the panel beside it ———

const Chip = ({ children }) => <li className='rounded-full bg-step px-2.5 py-1 text-[12px] leading-none'>{children}</li>

const RoomCard = ({ id }) => {
    const { room, floor } = layout.rooms[id]
    const building = room.status === 'building'
    return (
        <div>
            <p className='flex items-center justify-between gap-3 text-[12px] text-muted'>
                <span>{floor.name} · {room.tech}</span>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 ${building ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                    <span aria-hidden='true' className={`size-1.5 rounded-full ${building ? 'bg-amber-500' : 'bg-emerald-500'}`}/>
                    {building ? 'Under construction' : 'Open'}
                </span>
            </p>
            <h2 className='mt-3 text-[22px] leading-tight font-medium tracking-[-0.02em]'>{room.name}</h2>
            <p className='mt-2 text-[14px] leading-[1.5]'>{room.does}</p>
            {building && room.today && (
                <div className='mt-4 rounded-lg bg-ground p-3.5'>
                    <p className='text-[12px] font-medium'>Until it’s built</p>
                    <p className='mt-1 text-[13px] leading-[1.5] text-muted'>{room.today}</p>
                </div>
            )}
            <ul className='mt-4 flex flex-wrap gap-1.5' aria-label='Built with'>
                {room.builtWith.map((tool) => <Chip key={tool}>{tool}</Chip>)}
            </ul>
            <p className='mt-4 text-[12px] text-muted'>{room.cost}</p>
        </div>
    )
}

const JourneyCard = ({ journey, step, playing, onStep, onToggle }) => {
    const unfinished = journey.steps.some(({ room }) => layout.rooms[room].room.status === 'building')
    const done = !playing && step === journey.steps.length - 1
    return (
        <div>
            <div className='flex items-center justify-between gap-3'>
                <h2 className='text-[22px] leading-tight font-medium tracking-[-0.02em]'>{journey.label}</h2>
                <button type='button' onClick={onToggle}
                className='shrink-0 rounded-full bg-ink px-3 py-1.5 text-[12px] leading-none font-medium text-white transition-opacity hover:opacity-80'>
                    {playing ? 'Pause' : done ? 'Ride again' : 'Play'}
                </button>
            </div>
            <ol className='mt-4 grid gap-1'>
                {journey.steps.map(({ room, text }, i) => {
                    const on = i === step
                    return (
                        <li key={i}>
                            <button type='button' onClick={() => onStep(i)} aria-current={on ? 'step' : undefined}
                            className={`grid w-full grid-cols-[22px_1fr] gap-2 rounded-lg p-2 text-left transition-colors ${on ? 'bg-blue-600/8' : 'hover:bg-ground'}`}>
                                <span className={`mt-px grid size-[22px] place-items-center rounded-full text-[11px] font-medium ${on ? 'bg-blue-600 text-white' : 'bg-step text-muted'}`}>{i + 1}</span>
                                <span>
                                    <span className={`block text-[12px] ${on ? 'text-blue-600' : 'text-muted'}`}>{layout.rooms[room].room.name}</span>
                                    <span className={`block text-[14px] leading-[1.45] ${on ? 'text-ink' : 'text-muted'}`}>{text}</span>
                                </span>
                            </button>
                        </li>
                    )
                })}
            </ol>
            {unfinished && <p className='mt-3 text-[12px] leading-[1.45] text-muted'>Part of this route runs through floors still being built, so it shows how it will work once they’re finished.</p>}
        </div>
    )
}

const Building = () => {
    // Either a room is open ({ room }) or the lift is on a journey ({ journey, step, playing }).
    const [view, setView] = useState({ journey: 'visit', step: 0, playing: false })
    const figure = useRef(null)
    const card = useRef(null)
    const started = useRef(false)

    const journey = view.journey && journeys.find(({ id }) => id === view.journey)
    const active = journey ? journey.steps[view.step].room : view.room
    const carTop = layout.rooms[active].car

    // Set off on the first journey once the building scrolls into view (unless motion is turned down).
    useEffect(() => {
        if (reducedMotion() || !figure.current) return
        const watcher = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting || started.current) return
            started.current = true
            setView((v) => (v.journey === 'visit' && v.step === 0 && !v.playing ? { ...v, playing: true } : v))
        }, { threshold: 0.4 })
        watcher.observe(figure.current)
        return () => watcher.disconnect()
    }, [])

    // Move to the next stop every few seconds, and stop at the last one.
    useEffect(() => {
        if (!journey || !view.playing) return
        const timer = setTimeout(() => setView((v) => {
            const last = v.step + 1 >= journey.steps.length - 1
            return { ...v, step: v.step + 1, playing: !last }
        }), STEP_MS)
        return () => clearTimeout(timer)
    }, [journey, view.playing, view.step])

    // On phones the panel sits under the building: bring it into view when a room is tapped.
    const reveal = () => {
        const box = card.current?.getBoundingClientRect()
        if (box && box.top > window.innerHeight - 120) card.current.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
    }

    const pickRoom = (id) => { started.current = true; setView({ room: id }); reveal() }
    const pickJourney = (id) => { started.current = true; setView({ journey: id, step: 0, playing: !reducedMotion() }) }
    const toggle = () => setView((v) => {
        if (v.playing) return { ...v, playing: false }
        const restart = v.step >= journey.steps.length - 1
        return { ...v, step: restart ? 0 : v.step, playing: true }
    })

    return (
        <div className='grid items-start gap-x-[clamp(24px,4vw,64px)] gap-y-8 min-[900px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'>
            <figure ref={figure} className='min-w-0'>
                <Drawing active={active} carTop={carTop} onPick={pickRoom} riding={Boolean(journey)}/>
                <figcaption className='mt-4 text-[13px] leading-[1.45] text-muted'>
                    Tap any room to look inside. Rooms behind scaffolding are still being built.
                </figcaption>
            </figure>

            <div className='grid gap-4 min-[900px]:sticky min-[900px]:top-[84px]'>
                <div>
                    <p className='text-[12px] text-muted'>Ride the lift</p>
                    <ul className='mt-2 flex flex-wrap gap-1.5'>
                        {journeys.map(({ id, label }) => {
                            const on = view.journey === id
                            return (
                                <li key={id}>
                                    <button type='button' onClick={() => pickJourney(id)} aria-pressed={on}
                                    className={`rounded-full px-3 py-1.5 text-[13px] leading-none transition-colors ${on ? 'bg-ink text-white' : 'bg-step text-ink hover:bg-[#dcdce1]'}`}>{label}</button>
                                </li>
                            )
                        })}
                    </ul>
                </div>
                <div ref={card} aria-live='polite' className='scroll-mt-20 rounded-xl bg-white p-5 min-[900px]:p-6'>
                    {journey
                        ? <JourneyCard journey={journey} step={view.step} playing={view.playing} onStep={(i) => setView((v) => ({ ...v, step: i, playing: false }))} onToggle={toggle}/>
                        : <RoomCard id={view.room}/>}
                </div>
            </div>
        </div>
    )
}

export default Building
