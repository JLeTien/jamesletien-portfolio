'use client'

import { useId, useState } from 'react'

// The figures at the foot of Most played on the Listening dashboard, each on its own card. Each chart is one series, so one
// colour (the site's blue, in lighter steps for less) and no legend: its title says what's plotted. Every value is
// also in a table for screen readers, and pointing at a part of a chart reads it out on the chart itself.

export const Card = ({ title, note, children, className = '' }) => (
    <figure className={`min-w-0 ${className}`}>
        <figcaption className='mb-2.5'>
            <span className='block text-[13px] leading-[1.4] font-medium'>{title}</span>
            {note && <span className='block text-[12px] leading-[1.4] text-balance text-muted'>{note}</span>}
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

// Time listened, as "1 hr 42 min" or "38 min".
export const spent = (ms) => {
    const minutes = Math.round(ms / 60000)
    return minutes >= 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes} min`
}

// When songs were played, as the sun's path through a day: the arc over the horizon runs from 6am on the left, over
// noon, to 6pm on the right; a flatter one under it runs on through the night, past midnight at the bottom. Each hour
// is a ray out from the path with a dot for each play in it, so the busiest hours shine furthest; the busiest glows.
// `plays` is [{ at, time, name }], `at` the hour of the day as a fraction (14.5 for 2:30pm). The middle names the
// busiest hour, or the play pointed at. The dots come up from 6am onwards, like a sunrise, and a marker on the path
// shows the time now (`now`, the hour as a fraction, once the page knows it).
export const SunArc = ({ plays, hourly, now }) => {
    const [hover, setHover] = useState(null)
    const glow = useId()
    // a dot for each play, each with its song to point at; or, with `hourly` (every play kept, counted by hour), a dot
    // for each few plays, so no ray grows past a dozen dots, each pointing at its hour
    const per = hourly ? Math.max(1, Math.ceil(Math.max(...hourly) / 12)) : 1
    const hours = hourly
        ? hourly.map((n, h) => Array.from({ length: Math.ceil(n / per) }, (_, k) => ({ i: `${h}:${k}`, hour: h })))
        : Array.from({ length: 24 }, () => [])
    if (!hourly) {
        plays.forEach((play, i) => hours[Math.floor(play.at)].push({ ...play, i }))
        for (const hour of hours) hour.sort((a, b) => a.at - b.at)
    }
    const counts = hourly ?? hours.map((hour) => hour.length)
    const sizes = hours.map((hour) => hour.length)
    const busiest = counts.indexOf(Math.max(...counts))
    const most = Math.max(1, ...sizes)

    const cx = 120, R = 58, low = 24, reach = 46
    const gap = Math.min(5.6, reach / Math.max(1, most - 1))   // closer together when an hour has a lot
    const dot = Math.min(2.1, gap * 0.36)                       // with a little air between dots
    const night = Math.max(0, ...sizes.filter((_, h) => h < 6 || h >= 18)) // how far the night's rays reach, in dots
    const cy = R + Math.max(...sizes.filter((_, h) => h >= 6 && h < 18), 0) * gap + 10
    const height = cy + low + night * gap + 14

    // the point for an hour of the day, `k` dots out from the path
    const spot = (t, k = 0) => {
        if (t >= 6 && t < 18) {
            const a = Math.PI - ((t - 6) / 12) * Math.PI
            return [cx + (R + k * gap) * Math.cos(a), cy - (R + k * gap) * Math.sin(a)]
        }
        const a = -((((t - 18) % 24) + 24) % 24 / 12) * Math.PI
        return [cx + (R + k * gap) * Math.cos(a), cy - (low + k * gap) * Math.sin(a)]
    }
    const sun = spot(busiest + 0.5, (sizes[busiest] - 1) / 2)
    // the time now, written like a play's
    const nowTime = now == null ? null : `${Math.floor(now) % 12 || 12}:${String(Math.floor((now % 1) * 60)).padStart(2, '0')}${now < 12 ? 'am' : 'pm'}`
    const pointed = hourly ? hours.flat().find((d) => d.i === hover) : null
    const shown = hover === 'now' ? { time: nowTime, name: 'Now, in Brisbane' }
        : pointed ? { time: hourName(pointed.hour), name: `${counts[pointed.hour]} ${counts[pointed.hour] === 1 ? 'play' : 'plays'}` }
        : hover != null ? plays[hover] : null
    // with a dot for each few plays, pointing at one lights up its whole hour
    const lit = (d) => hover == null || hover === 'now' ? true : pointed ? d.hour === pointed.hour : d.i === hover
    const clip = (text, n) => (text.length > n ? `${text.slice(0, n - 1)}…` : text)

    return (
        <>
            <svg viewBox={`0 0 240 ${height.toFixed(1)}`} className='mx-auto block w-full max-w-[clamp(160px,12vw,215px)]' role='img'
            aria-label={`Plays through the day, most at ${hourName(busiest)}`} onPointerLeave={() => setHover(null)}>
                <defs>
                    <radialGradient id={glow}>
                        <stop offset='0%' stopColor='#155dfc' stopOpacity='0.28'/>
                        <stop offset='100%' stopColor='#155dfc' stopOpacity='0'/>
                    </radialGradient>
                </defs>
                <circle cx={sun[0]} cy={sun[1]} r={Math.max(16, (counts[busiest] * gap) / 2 + 10)} fill={`url(#${glow})`}
                className='[animation:rise_1.2s_ease-out_0.9s_both] motion-reduce:[animation:none] [transform-box:fill-box] [transform-origin:center]'/>
                <line x1={cx - R - 12} x2={cx + R + 12} y1={cy} y2={cy} className='stroke-step' strokeWidth='1'/>
                <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`} fill='none' className='stroke-step' strokeWidth='1.5'/>
                <path d={`M ${cx + R} ${cy} A ${R} ${low} 0 0 1 ${cx - R} ${cy}`} fill='none' className='stroke-step' strokeWidth='1.5' strokeDasharray='2 3'/>
                <text x={cx - R - 16} y={cy + 3.5} textAnchor='end' className='fill-muted text-[10px]'>6am</text>
                <text x={cx + R + 16} y={cy + 3.5} className='fill-muted text-[10px]'>6pm</text>
                <text x={cx} y={cy - R + 15} textAnchor='middle' className='fill-muted text-[10px]'>12pm</text>
                <text x={cx} y={cy + low - 10} textAnchor='middle' className='fill-muted text-[10px]'>12am</text>
                {hours.flatMap((hour, h) => hour.map((play, k) => {
                    const [x, y] = spot(h + 0.5, k)
                    // hours in order from 6am, each a little after the last, its dots from the path outwards
                    const delay = (((h - 6 + 24) % 24) * 34) + k * 22
                    return (
                        <g key={play.i} onPointerEnter={() => setHover(play.i)}>
                            <circle cx={x} cy={y} r={Math.max(3, gap / 2 + 0.5)} fill='transparent'/>
                            <circle cx={x} cy={y} r={hover === play.i || (pointed && lit(play)) ? dot + 1.1 : dot} pointerEvents='none' style={{ '--delay': `${delay}ms` }}
                            className={`fill-blue-600 transition-opacity [transform-box:fill-box] [transform-origin:center]
                            [animation:rise_0.5s_cubic-bezier(0.22,1,0.36,1)_var(--delay)_both] motion-reduce:[animation:none]
                            ${lit(play) ? '' : 'opacity-30'}`}/>
                        </g>
                    )
                }))}
                {/* now: a ring on the path at the time, gently pulsing */}
                {now != null && (() => {
                    const [x, y] = spot(now)
                    return (
                        <g onPointerEnter={() => setHover('now')}>
                            <circle cx={x} cy={y} r='7' fill='transparent'/>
                            <circle cx={x} cy={y} r='4' className='fill-blue-600/30 [transform-box:fill-box] [transform-origin:center] [animation:ping_2.4s_cubic-bezier(0,0,0.2,1)_infinite] motion-reduce:[animation:none]'/>
                            <circle cx={x} cy={y} r='3.4' className='fill-ink stroke-ground' strokeWidth='1.6'/>
                        </g>
                    )
                })()}
                <text x={cx} y={cy - 22} textAnchor='middle' className='fill-ink text-[18px] font-semibold'>{shown ? shown.time : hourName(busiest)}</text>
                <text x={cx} y={cy - 9} textAnchor='middle' className='fill-muted text-[10px]'>
                    {shown ? clip(shown.name, 22) : `${counts[busiest]} ${counts[busiest] === 1 ? 'play' : 'plays'}, the most`}
                </text>
            </svg>
            <Table title='Plays by hour of the day' rows={counts.map((n, h) => [hourName(h), n])}/>
        </>
    )
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const dayLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const plusDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const dayName = (day) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))

// How long I listened each day over the last `weeks` weeks, as a calendar: a row for each day of the week (Monday at
// the top), a column for each week (this one on the right), months named above; a darker blue the longer.
// `days` is { '2026-12-28': { n, ms } } by date in my time zone, `today` today's date, and `since` the day counting
// began: days before it are fainter, as not counted, rather than shown as days with no music. The line under it
// names the longest day, or the one pointed at.
export const DayGrid = ({ days, today, since, weeks = 26 }) => {
    const [hover, setHover] = useState(null)
    const monday = plusDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7))
    const first = plusDays(monday, -7 * (weeks - 1))
    const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => plusDays(first, w * 7 + d)))
    const shown = columns.flat().filter((day) => day <= today && day >= since)
    // four steps of one blue, split by rank among the days with any music, so one long day doesn't wash out the rest
    const ranked = shown.map((day) => days[day]?.ms ?? 0).filter((ms) => ms > 0).sort((a, b) => a - b)
    const cut = [0.25, 0.5, 0.75].map((q) => ranked[Math.floor(q * (ranked.length - 1))] ?? 0)
    const shade = (ms) => ms === 0 ? 'bg-step' : ['bg-blue-600/25', 'bg-blue-600/45', 'bg-blue-600/70', 'bg-blue-600'][cut.filter((c) => ms > c).length]
    const longest = shown.reduce((a, day) => ((days[day]?.ms ?? 0) > (days[a]?.ms ?? 0) ? day : a), shown[0])
    const line = (day) => {
        if (day < since) return <>Counting since {dayName(since)}</>
        const { n = 0, ms = 0 } = days[day] ?? {}
        return n === 0 ? <>{dayName(day)}: none</> : <>{dayName(day)}: <span className='font-medium text-ink tabular-nums'>{spent(ms)}</span>, {n} {n === 1 ? 'song' : 'songs'}</>
    }
    return (
        <div onPointerLeave={() => setHover(null)}>
            <div aria-hidden='true' className='grid gap-[2px] text-[10px] leading-none text-muted' style={{ gridTemplateColumns: `0.9rem repeat(${weeks}, minmax(0, 1fr))` }}>
                {/* the months, over the first week starting in each */}
                <span/>
                {columns.map((week, w) => {
                    const starts = w === 0 || week[0].slice(5, 7) !== columns[w - 1][0].slice(5, 7)
                    return <span key={week[0]} className='overflow-visible pb-1 whitespace-nowrap'>{starts && w < weeks - 2 ? monthNames[Number(week[0].slice(5, 7)) - 1] : ''}</span>
                })}
                {dayLetters.map((letter, d) => [
                    <span key={`l${d}`} className='self-center'>{d % 2 === 0 ? letter : ''}</span>,
                    ...columns.map((week) => {
                        const day = week[d]
                        if (day > today) return <span key={day}/>
                        const counted = day >= since
                        return (
                            <span key={day} onPointerEnter={() => setHover(day)}
                            className={`aspect-square rounded-[2px] transition-opacity ${counted ? shade(days[day]?.ms ?? 0) : 'bg-step/40'}
                            ${day === today ? 'ring-1 ring-ink/40 ring-offset-1 ring-offset-ground' : ''} ${hover && hover !== day ? 'opacity-50' : ''}`}/>
                        )
                    }),
                ])}
            </div>
            {(hover || longest) && (
                <p aria-hidden='true' className='mt-2 text-[12px] leading-[1.4] text-muted'>
                    {hover ? line(hover) : <>Longest: {line(longest)}</>}
                </p>
            )}
            <Table title='Time listened each day' rows={shown.map((day) => [dayName(day), `${spent(days[day]?.ms ?? 0)}, ${days[day]?.n ?? 0} songs`])}/>
        </div>
    )
}
