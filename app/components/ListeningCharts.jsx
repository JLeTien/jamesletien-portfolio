'use client'

import { useState } from 'react'

// Small charts for the Listening page. Each is one series, so one colour (the site's blue) and no legend: its title
// says what's plotted. Bars are thin, rounded at the data end and square on the baseline, with a 2px gap between
// neighbours. Every value is in a table that screen readers get, and each column shows its value on hover.

// A chart's title and one line about it, over the plot.
const Caption = ({ title, note }) => (
    <figcaption className='mb-3 text-[13px] leading-[1.4]'>
        <span className='font-medium'>{title}</span>
        {note && <span className='block text-[12px] text-muted'>{note}</span>}
    </figcaption>
)

// The values as a table, for screen readers.
const Table = ({ title, rows, unit }) => (
    <table className='sr-only'>
        <caption>{title}</caption>
        <tbody>
            {rows.map((row) => (
                <tr key={row.key}><th scope='row'>{row.label}</th><td>{row.value} {unit}</td></tr>
            ))}
        </tbody>
    </table>
)

// The row of labels under the columns, in px.
const axis = 20

// Columns over time or the hours of a day. `data` is [{ key, label, value }] in order; `ticks` names a few of them
// under the axis ({ [key]: '6am' }); `unit` names a value ('songs'). The tallest column carries its value.
export const Columns = ({ title, note, data, ticks = {}, unit, height = 88 }) => {
    const [hover, setHover] = useState(null)
    const max = Math.max(1, ...data.map((d) => d.value))
    const peak = data.findIndex((d) => d.value === max)
    const at = (i) => `${((i + 0.5) / data.length) * 100}%`
    return (
        <figure className='min-w-0'>
            <Caption title={title} note={note}/>
            {/* 16px of headroom over the tallest column, for its value */}
            <div aria-hidden='true' className='relative pt-4' onPointerLeave={() => setHover(null)}>
                <div className='flex items-end gap-[2px] border-b border-step' style={{ height }}>
                    {data.map((d, i) => (
                        <div key={d.key} onPointerEnter={() => setHover(i)}
                        className='flex h-full flex-1 items-end justify-center'>
                            {d.value > 0 && (
                                <div className={`w-full max-w-[24px] rounded-t-[4px] bg-blue-600 transition-opacity ${hover != null && hover !== i ? 'opacity-40' : ''}`}
                                style={{ height: `${(d.value / max) * 100}%` }}/>
                            )}
                        </div>
                    ))}
                </div>
                {/* the peak's value sits on its cap, unless another column is being read */}
                {hover == null && data[peak]?.value > 0 && (
                    <span className='absolute text-[11px] leading-none font-medium tabular-nums'
                    style={{ left: at(peak), bottom: `calc(${axis}px + ${height}px + 3px)`, transform: 'translateX(-50%)' }}>{max}</span>
                )}
                {hover != null && (
                    <span className='pointer-events-none absolute z-10 rounded-md bg-ink px-2 py-1 text-[11px] leading-[1.3] whitespace-nowrap text-white shadow-sm'
                    style={{ left: `clamp(0px, calc(${at(hover)} - 3rem), calc(100% - 6rem))`, bottom: `calc(${axis}px + ${height}px + 4px)` }}>
                        <strong className='font-semibold'>{data[hover].value} {unit}</strong> <span className='text-white/70'>{data[hover].label}</span>
                    </span>
                )}
                <div className='relative text-[11px] leading-none text-muted' style={{ height: axis }}>
                    {data.map((d, i) => ticks[d.key] && (
                        <span key={d.key} className='absolute top-1.5 -translate-x-1/2 whitespace-nowrap' style={{ left: at(i) }}>{ticks[d.key]}</span>
                    ))}
                </div>
            </div>
            <Table title={title} rows={data} unit={unit}/>
        </figure>
    )
}

// Shares of a whole as horizontal bars, largest first, each with its percentage at the tip.
// `rows` is [{ key, label, value }]; the shares are of their total.
export const Shares = ({ title, note, rows }) => {
    const total = rows.reduce((sum, row) => sum + row.value, 0) || 1
    const max = Math.max(1, ...rows.map((row) => row.value))
    const percent = (value) => `${Math.round((value / total) * 100)}%`
    return (
        <figure className='min-w-0'>
            <Caption title={title} note={note}/>
            <ul aria-hidden='true' className='grid gap-[7px] text-[12px] leading-none'>
                {rows.map((row) => (
                    <li key={row.key} className='grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-2'>
                        <span className='truncate text-muted'>{row.label}</span>
                        <span className='flex items-center gap-1.5'>
                            <span className='block h-[10px] rounded-r-[4px] bg-blue-600' style={{ width: `calc((100% - 2.5rem) * ${row.value / max})` }}/>
                            <span className='tabular-nums'>{percent(row.value)}</span>
                        </span>
                    </li>
                ))}
            </ul>
            <Table title={title} rows={rows.map((row) => ({ ...row, value: percent(row.value) }))} unit=''/>
        </figure>
    )
}

// A single figure: what it is, the number, and a line of context.
export const Stat = ({ label, value, note }) => (
    <div className='min-w-0'>
        <p className='text-[12px] leading-[1.4] text-muted'>{label}</p>
        <p className='mt-0.5 text-[clamp(1.125rem,0.95rem+0.5vw,1.4rem)] leading-[1.15] font-semibold tracking-[-0.02em]'>{value}</p>
        {note && <p className='mt-0.5 truncate text-[12px] leading-[1.4] text-muted'>{note}</p>}
    </div>
)
