'use client'

import { useState } from 'react'
import Image from 'next/image'

// The figures along the bottom of the Listening dashboard, each on its own card. Each chart is one series, so one
// colour (the site's blue, in lighter steps for less) and no legend: its title says what's plotted. Every value is
// also in a table for screen readers, and pointing at a part of a chart reads it out on the chart itself.

export const Card = ({ title, note, children, className = '' }) => (
    <figure className={`min-w-0 rounded-2xl bg-white p-[clamp(14px,1.4vw,20px)] ${className}`}>
        <figcaption className='mb-2.5'>
            <span className='block text-[13px] leading-[1.4] font-medium'>{title}</span>
            {note && <span className='block text-[12px] leading-[1.4] text-muted'>{note}</span>}
        </figcaption>
        {children}
    </figure>
)

const Table = ({ title, rows }) => (
    <table className='sr-only'>
        <caption>{title}</caption>
        <tbody>{rows.map(([label, value]) => <tr key={label}><th scope='row'>{label}</th><td>{value}</td></tr>)}</tbody>
    </table>
)

export const hourName = (h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`

// The point at radius r and angle a (radians, 0 at the top, clockwise) around (c, c).
const point = (c, r, a) => [c + r * Math.sin(a), c - r * Math.cos(a)]
const at = (c, r, a) => point(c, r, a).map((n) => n.toFixed(2)).join(' ')

// A wedge of a ring between radii r0 and r1, from angle a0 to a1.
const wedge = (c, r0, r1, a0, a1) =>
    `M ${at(c, r0, a0)} L ${at(c, r1, a0)} A ${r1} ${r1} 0 0 1 ${at(c, r1, a1)} L ${at(c, r0, a1)} A ${r0} ${r0} 0 0 0 ${at(c, r0, a0)} Z`

// A 24-hour clock of when songs were played: midnight at the top, noon at the bottom, each hour a wedge that reaches
// further out the more was played in it. `hours` is 24 counts, from midnight. The middle names the busiest hour, or
// the one being pointed at.
export const Clock = ({ hours }) => {
    const [hover, setHover] = useState(null)
    const size = 160, c = size / 2, inner = 26, outer = 58
    const max = Math.max(1, ...hours)
    const busiest = hours.indexOf(Math.max(...hours))
    const shown = hover ?? busiest
    const step = (Math.PI * 2) / 24
    const gap = 0.03  // about 2px of air between wedges, as an angle
    return (
        <>
            <svg viewBox={`0 0 ${size} ${size}`} className='mx-auto block w-full max-w-[clamp(110px,8.5vw,140px)]' role='img'
            aria-label={`Plays by hour of the day, most at ${hourName(busiest)}`} onPointerLeave={() => setHover(null)}>
                <circle cx={c} cy={c} r={outer} fill='none' className='stroke-step' strokeWidth='1'/>
                {hours.map((n, h) => {
                    const a0 = h * step + gap, a1 = (h + 1) * step - gap
                    return (
                        <g key={h} onPointerEnter={() => setHover(h)}>
                            {/* the whole slice is the target, not just the painted wedge */}
                            <path d={wedge(c, inner - 6, outer + 4, h * step, (h + 1) * step)} fill='transparent'/>
                            <path d={wedge(c, inner, n > 0 ? inner + ((outer - inner) * n) / max : inner + 1.5, a0, a1)}
                            className={`transition-opacity ${n > 0 ? 'fill-blue-600' : 'fill-step'} ${hover != null && hover !== h ? 'opacity-35' : ''}`}/>
                        </g>
                    )
                })}
                {[[0, '12am'], [6, '6am'], [12, '12pm'], [18, '6pm']].map(([h, label]) => {
                    const [x, y] = point(c, outer + 12, h * step)
                    return <text key={label} x={x} y={y + 3.5} textAnchor='middle' className='fill-muted text-[10px]'>{label}</text>
                })}
                <text x={c} y={c + 1} textAnchor='middle' className='fill-ink text-[14px] font-semibold'>{hourName(shown)}</text>
                <text x={c} y={c + 13} textAnchor='middle' className='fill-muted text-[10px]'>{hours[shown]} {hours[shown] === 1 ? 'play' : 'plays'}</text>
            </svg>
            <Table title='Plays by hour of the day' rows={hours.map((n, h) => [hourName(h), n])}/>
        </>
    )
}

const monthLetters = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Songs liked each month as a grid: a row for each year, a square for each month, a darker blue the more were liked.
// `months` is [{ month: '2025-01', n }], oldest first. The line under it names the busiest month, or the one pointed at.
export const LikedGrid = ({ months }) => {
    const [hover, setHover] = useState(null)
    const counts = Object.fromEntries(months.map(({ month, n }) => [month, n]))
    const years = [...new Set(months.map(({ month }) => month.slice(0, 4)))]
    // four steps of one blue, lightest for the fewest. The steps split the months with any likes into quarters by
    // rank, so one huge month doesn't wash all the others out to the palest step.
    const ranked = months.map(({ n }) => n).filter((n) => n > 0).sort((a, b) => a - b)
    const cut = [0.25, 0.5, 0.75].map((q) => ranked[Math.floor(q * (ranked.length - 1))] ?? 0)
    const shade = (n) => n === 0 ? 'bg-step' : ['bg-blue-600/25', 'bg-blue-600/45', 'bg-blue-600/70', 'bg-blue-600'][cut.filter((c) => n > c).length]
    const busiest = months.reduce((a, b) => (b.n > a.n ? b : a), months[0])
    const read = hover ?? busiest?.month
    const label = (month) => `${monthNames[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`
    return (
        <div onPointerLeave={() => setHover(null)}>
            <div aria-hidden='true' className='grid grid-cols-[2.1rem_repeat(12,minmax(0,1fr))] gap-[3px] text-[10px] leading-none text-muted'>
                <span/>
                {monthLetters.map((letter, i) => <span key={i} className='pb-0.5 text-center'>{letter}</span>)}
                {years.map((year) => [
                    <span key={year} className='self-center tabular-nums'>{year}</span>,
                    ...monthLetters.map((_, i) => {
                        const month = `${year}-${String(i + 1).padStart(2, '0')}`
                        const known = month in counts
                        return (
                            <span key={month} onPointerEnter={() => known && setHover(month)}
                            className={`h-[clamp(8px,0.75vw,13px)] rounded-[3px] transition-opacity ${known ? shade(counts[month]) : ''} ${hover && hover !== month && known ? 'opacity-50' : ''}`}/>
                        )
                    }),
                ])}
            </div>
            {read && (
                <p aria-hidden='true' className='mt-2 text-[12px] leading-[1.4] text-muted'>
                    <span className='font-medium text-ink tabular-nums'>{counts[read]}</span> liked in {label(read)}{!hover && ', the most in a month'}
                </p>
            )}
            <Table title='Songs liked each month' rows={months.map(({ month, n }) => [label(month), n])}/>
        </div>
    )
}

// Round artist photos, overlapping a little, each linking to the artist on Spotify, with the name in a tooltip.
export const Faces = ({ artists, size = 36 }) => (
    <ul className='flex'>
        {artists.map((artist, i) => (
            <li key={artist.id} className={i ? '-ml-2' : ''} style={{ zIndex: artists.length - i }}>
                <a href={artist.link} target='_blank' rel='noreferrer' title={artist.name}
                className='block overflow-hidden rounded-full bg-step ring-2 ring-white transition-transform hover:-translate-y-0.5'
                style={{ width: size, height: size }}>
                    {artist.image && <Image src={artist.image} alt={artist.name} width={size * 2} height={size * 2} className='size-full object-cover'/>}
                </a>
            </li>
        ))}
    </ul>
)
