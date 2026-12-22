// Isometric drawing: points in the house's 3D space (x to the right and towards you, y to the left and towards
// you, z up) are flattened onto the page the way an architect's axonometric is drawn. Only the three faces that
// look towards the viewer are ever seen: the top, the front-left (y = far edge) and the front-right (x = far edge).

export const INK = '#2f2c28'
const C = Math.cos(Math.PI / 6)

export const project = (x, y, z) => [(x - y) * C, (x + y) / 2 - z]
export const points = (list) => list.map(([x, y, z]) => project(x, y, z).map((n) => n.toFixed(1)).join(',')).join(' ')

// Washes for each material: the top is lit, the right face half-lit, the left face in shade.
export const materials = {
    concrete: ['#f3e9d2', '#e2d4b4', '#cdbd9a'],
    stone: ['#cfc5b3', '#b8ad98', '#a19682'],
    glass: ['#d7e8e6', '#bfd8d8', '#a8c8ca'],
    recess: ['#6d635a', '#5b5249', '#4d453d'],
    rock: ['#c0b6a4', '#aca290', '#978d7b'],
    earth: ['#d5dcb6', '#c4af8a', '#ae9977'],
    wall: [INK, '#ece6da', '#dcd5c7'],
    white: ['#ffffff', '#f2efe8', '#e3ded4'],
    wood: ['#dcaa70', '#c7925a', '#b07e4a'],
    steel: ['#e2e7ee', '#ccd4df', '#b6c0cf'],
    safe: ['#77748a', '#64617a', '#545168'],
    blueprint: ['#5f8bc8', '#4f79b5', '#426aa3'],
}

// A box from (x, y, z), w along x, d along y, h up. `hatch` names a pattern laid over its side faces.
export const Box = ({ x, y, z, w, d, h, m = 'concrete', line = 1, hatch, opacity }) => {
    const [top, right, left] = materials[m]
    const x1 = x + w, y1 = y + d, z1 = z + h
    const faces = {
        left: points([[x, y1, z1], [x1, y1, z1], [x1, y1, z], [x, y1, z]]),
        right: points([[x1, y, z1], [x1, y1, z1], [x1, y1, z], [x1, y, z]]),
        top: points([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]]),
    }
    return (
        <g opacity={opacity} stroke={INK} strokeWidth={line} strokeLinejoin='round'>
            <polygon points={faces.left} fill={left}/>
            <polygon points={faces.right} fill={right}/>
            {hatch && <polygon points={faces.left} fill={`url(#${hatch}-l)`} stroke='none'/>}
            {hatch && <polygon points={faces.right} fill={`url(#${hatch}-r)`} stroke='none'/>}
            <polygon points={faces.top} fill={top}/>
        </g>
    )
}

// A flat shape lying at height z.
export const Flat = ({ corners, z, ...rest }) => <polygon points={points(corners.map(([x, y]) => [x, y, z]))} {...rest}/>

// The hatching patterns, each drawn twice: tilted to lie along the front-left faces (-l) and front-right faces (-r).
const tilt = { l: 'skewY(30)', r: 'skewY(-30)' }
export const Patterns = () => (
    <>
        {['l', 'r'].map((side) => (
            <g key={side}>
                <pattern id={`courses-${side}`} width='14' height='7' patternUnits='userSpaceOnUse' patternTransform={tilt[side]}>
                    <line x1='0' y1='6.5' x2='14' y2='6.5' stroke={INK} strokeOpacity='0.35' strokeWidth='0.6'/>
                    <line x1='9' y1='0' x2='9' y2='6.5' stroke={INK} strokeOpacity='0.2' strokeWidth='0.5'/>
                </pattern>
                <pattern id={`strata-${side}`} width='8' height='8' patternUnits='userSpaceOnUse' patternTransform={`${tilt[side]} rotate(45)`}>
                    <line x1='0' y1='0' x2='0' y2='8' stroke={INK} strokeOpacity='0.16' strokeWidth='0.7'/>
                </pattern>
                <pattern id={`mullions-${side}`} width='18' height='40' patternUnits='userSpaceOnUse' patternTransform={tilt[side]}>
                    <line x1='0.5' y1='0' x2='0.5' y2='40' stroke='#b5452f' strokeWidth='1.6'/>
                    <line x1='4' y1='36' x2='12' y2='6' stroke='#ffffff' strokeOpacity='0.6' strokeWidth='1.2'/>
                </pattern>
            </g>
        ))}
        <pattern id='works' width='7' height='7' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'>
            <line x1='0' y1='0' x2='0' y2='7' stroke={INK} strokeOpacity='0.28' strokeWidth='1'/>
        </pattern>
        <pattern id='paper' width='40' height='40' patternUnits='userSpaceOnUse'>
            <path d='M40 0 H0 V40' fill='none' stroke='#e4dccb' strokeWidth='0.8'/>
        </pattern>
    </>
)
