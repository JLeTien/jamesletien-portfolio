// A dark, faceted rock that slowly turns in the footer. Hovering it grows moss outward from the cursor,
// spreading further the longer you stay; once you leave, the moss withers back to bare stone.
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// ---- noise: classic 3D Perlin, seeded so the rock is the same shape on every visit ----

const perm = new Uint8Array(512)
{
    let seed = 11
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const p = [...Array(256).keys()]
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]]
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255]
}
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const lerp = (a, b, t) => a + (b - a) * t
const grad = (h, x, y, z) => {
    const u = h < 8 ? x : y
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z
    return (h & 1 ? -u : u) + (h & 2 ? -v : v)
}
function noise(x, y, z) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z)
    const u = fade(x), v = fade(y), w = fade(z)
    const A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z
    const B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z
    return lerp(
        lerp(lerp(grad(perm[AA] & 15, x, y, z), grad(perm[BA] & 15, x - 1, y, z), u),
            lerp(grad(perm[AB] & 15, x, y - 1, z), grad(perm[BB] & 15, x - 1, y - 1, z), u), v),
        lerp(lerp(grad(perm[AA + 1] & 15, x, y, z - 1), grad(perm[BA + 1] & 15, x - 1, y, z - 1), u),
            lerp(grad(perm[AB + 1] & 15, x, y - 1, z - 1), grad(perm[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w)
}

// ---- the rock: a sphere pushed in and out by noise, then stretched into a squat boulder ----

const STRETCH = new THREE.Vector3(1.22, 0.98, 1.05)

// distance from the centre to the surface along a unit direction
function surfaceRadius(x, y, z) {
    let r = 1
    r += 0.26 * noise(x * 1.1 + 4.1, y * 1.1, z * 1.1) + 0.12 * noise(x * 2.3, y * 2.3 + 7.7, z * 2.3)
    // sharp creases where broken faces meet
    r += 0.11 * (0.5 - Math.abs(noise(x * 2.6 + 1.3, y * 2.6, z * 2.6 - 2.1)))
    r += 0.05 * (0.5 - Math.abs(noise(x * 5.5, y * 5.5 - 4.2, z * 5.5)))
    r += 0.02 * noise(x * 12, y * 12 + 3, z * 12) // chips
    return r
}

function buildRock() {
    let geometry = new THREE.IcosahedronGeometry(1, 44)
    geometry.deleteAttribute('normal')
    geometry.deleteAttribute('uv')
    geometry = mergeVertices(geometry)
    const position = geometry.attributes.position
    // each spot's own head start or lag, so moss arrives and leaves in patches rather than a clean circle
    const patchiness = new Float32Array(position.count)
    const v = new THREE.Vector3()
    for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).normalize()
        patchiness[i] = noise(v.x * 4 + 9, v.y * 4, v.z * 4) + 0.5
        v.multiplyScalar(surfaceRadius(v.x, v.y, v.z)).multiply(STRETCH)
        position.setXYZ(i, v.x, v.y, v.z)
    }
    geometry.computeVertexNormals()
    const moss = new THREE.BufferAttribute(new Float32Array(position.count), 1)
    moss.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('moss', moss)
    return { geometry, patchiness }
}

// Where a ray (in the rock's own space) first touches the surface. The rock is a stretched blob around its
// centre, so undo the stretch, step along the ray until it dips inside, then narrow down on the crossing.
const unstretched = new THREE.Ray()
const probe = new THREE.Vector3()
const inside = (t) => {
    unstretched.at(t, probe)
    const length = probe.length()
    return length < surfaceRadius(probe.x / length, probe.y / length, probe.z / length)
}
function hitRock(ray, target) {
    unstretched.origin.copy(ray.origin).divide(STRETCH)
    unstretched.direction.copy(ray.direction).divide(STRETCH)
    const d = unstretched.direction, o = unstretched.origin
    // only search where the ray passes through a sphere the rock fits inside
    const a = d.dot(d), b = o.dot(d), c = o.dot(o) - 1.5 * 1.5
    const disc = b * b - a * c
    if (disc < 0) return null
    const t0 = (-b - Math.sqrt(disc)) / a, t1 = (-b + Math.sqrt(disc)) / a
    const steps = 64
    let before = t0
    for (let s = 1; s <= steps; s++) {
        const t = t0 + ((t1 - t0) * s) / steps
        if (inside(t)) {
            let lo = before, hi = t
            for (let k = 0; k < 10; k++) {
                const mid = (lo + hi) / 2
                if (inside(mid)) hi = mid
                else lo = mid
            }
            return unstretched.at(hi, target).multiply(STRETCH)
        }
        before = t
    }
    return null
}

// ---- shading: faceted near-black stone, and soft, speckled moss with a velvety rim ----

const vertexShader = /* glsl */ `
attribute float moss;
varying vec3 vLocal;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vMoss;

float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

void main() {
    // moss stands a little proud of the stone, unevenly, like little cushions
    float cushion = moss * (0.012 + 0.03 * hash(floor(position * 40.0)));
    vec4 world = modelMatrix * vec4(position + normal * cushion, 1.0);
    vLocal = position;
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vMoss = moss;
    gl_Position = projectionMatrix * viewMatrix * world;
}
`

const fragmentShader = /* glsl */ `
varying vec3 vLocal;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vMoss;

float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

void main() {
    // a ragged edge where moss meets stone
    float edge = vnoise(vLocal * 14.0) * 0.6 + vnoise(vLocal * 42.0) * 0.4;
    float m = smoothstep(0.35, 0.65, vMoss + (edge - 0.5) * 0.7);

    // stone shows its facets; moss softens them
    vec3 facet = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 n = normalize(mix(facet, normalize(vNormal), m * 0.85));
    vec3 view = normalize(cameraPosition - vWorld);

    vec3 key = normalize(vec3(-0.5, 0.85, 0.6));
    vec3 fill = normalize(vec3(0.8, -0.2, 0.5));
    float lit = max(dot(n, key), 0.0) * 1.8 + max(dot(n, fill), 0.0) * 0.3 + (0.5 + 0.5 * n.y) * 0.25;

    float grain = vnoise(vLocal * 60.0) * 0.5 + vnoise(vLocal * 8.0) * 0.5;
    vec3 stone = vec3(0.014, 0.014, 0.016) * (0.6 + 0.8 * grain);
    float glint = pow(max(dot(reflect(-key, n), view), 0.0), 40.0) * 0.06 * (1.0 - m);

    float tone = vnoise(vLocal * 11.0);
    float tufts = vnoise(vLocal * 70.0);
    vec3 green = mix(vec3(0.008, 0.022, 0.005), vec3(0.05, 0.1, 0.018), tone);
    green = mix(green, vec3(0.14, 0.2, 0.04), smoothstep(0.8, 0.98, tufts));
    float sheen = pow(1.0 - max(dot(n, view), 0.0), 2.5) * m;

    vec3 colour = mix(stone, green, m) * lit + glint + sheen * vec3(0.07, 0.11, 0.025);
    gl_FragColor = vec4(pow(colour, vec3(1.0 / 2.2)), 1.0);
}
`

// ---- the scene ----

export function createMossRock(canvas) {
    let renderer
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    } catch {
        return () => {} // no WebGL: the footer simply goes without its rock
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20)
    camera.position.set(0, 0.15, 6.2)
    camera.lookAt(0, 0, 0)

    const { geometry, patchiness } = buildRock()
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader })
    const rock = new THREE.Mesh(geometry, material)
    rock.rotation.set(0.15, -0.6, 0.08)
    scene.add(rock)

    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const position = geometry.attributes.position
    const moss = geometry.attributes.moss
    const reach = new Float32Array(position.count) // how mossy each spot is heading towards

    const pointer = new THREE.Vector2()
    let pointerIn = false
    const raycaster = new THREE.Raycaster()
    const localRay = new THREE.Ray()
    const toLocal = new THREE.Matrix4()
    const hit = new THREE.Vector3()
    let touching = false
    let hoverTime = 0 // how long the cursor has rested on the rock, which sets how far the moss spreads
    let awayTime = 10
    let growing = false

    const resize = () => {
        const { clientWidth: width, clientHeight: height } = canvas
        if (!width || !height) return
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        // keep the whole rock in frame on narrow screens
        camera.position.z = 6.2 * Math.max(1, 1.45 / camera.aspect)
        camera.updateProjectionMatrix()
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    resize()

    const onMove = (e) => {
        const bounds = canvas.getBoundingClientRect()
        pointer.set(((e.clientX - bounds.left) / bounds.width) * 2 - 1, -((e.clientY - bounds.top) / bounds.height) * 2 + 1)
        pointerIn = true
    }
    const onLeave = () => (pointerIn = false)
    const onUp = (e) => e.pointerType !== 'mouse' && onLeave()
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('pointercancel', onLeave)
    canvas.addEventListener('pointerup', onUp)

    const smoothstep = (a, b, x) => {
        const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
        return t * t * (3 - 2 * t)
    }

    function growMoss(dt) {
        if (touching) {
            hoverTime += dt
            awayTime = 0
        } else {
            awayTime += dt
            if (awayTime > 0.6) hoverTime = 0
        }
        if (!touching && !growing) return
        const radius = Math.min(0.35 + hoverTime * 0.5, 3.4)
        const withering = awayTime > 1.2
        const ease = Math.min(1, dt * 3)
        let any = false
        for (let i = 0; i < position.count; i++) {
            if (touching) {
                const dx = position.getX(i) - hit.x, dy = position.getY(i) - hit.y, dz = position.getZ(i) - hit.z
                const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) + (0.5 - patchiness[i]) * 0.35
                const cover = 1 - smoothstep(radius * 0.55, radius, distance)
                if (cover > reach[i]) reach[i] = cover
            } else if (withering && reach[i] > 0) {
                reach[i] = Math.max(0, reach[i] - dt * (0.16 + 0.24 * patchiness[i]))
            }
            const value = moss.array[i] + (reach[i] - moss.array[i]) * ease
            moss.array[i] = value
            if (value > 0.001 || reach[i] > 0) any = true
        }
        moss.needsUpdate = true
        growing = any
    }

    const clock = new THREE.Clock()
    let tiltX = 0, tiltY = 0
    function frame() {
        const dt = Math.min(clock.getDelta(), 0.05)
        if (!reduceMotion.matches) rock.rotation.y += dt * 0.07
        // lean gently towards the cursor
        tiltX += ((pointerIn ? -pointer.y * 0.12 : 0) - tiltX) * Math.min(1, dt * 2)
        tiltY += ((pointerIn ? pointer.x * 0.18 : 0) - tiltY) * Math.min(1, dt * 2)
        rock.rotation.x = 0.15 + tiltX
        rock.rotation.z = 0.08 + tiltY * 0.3
        rock.updateMatrixWorld()

        touching = false
        if (pointerIn) {
            raycaster.setFromCamera(pointer, camera)
            toLocal.copy(rock.matrixWorld).invert()
            localRay.copy(raycaster.ray).applyMatrix4(toLocal)
            touching = hitRock(localRay, hit) !== null
        }
        canvas.style.cursor = touching ? 'pointer' : ''
        growMoss(dt)
        renderer.render(scene, camera)
    }

    // only animate while the footer is on screen
    const visibility = new IntersectionObserver(([entry]) => {
        clock.getDelta()
        renderer.setAnimationLoop(entry.isIntersecting ? frame : null)
    })
    visibility.observe(canvas)

    return () => {
        visibility.disconnect()
        resizeObserver.disconnect()
        renderer.setAnimationLoop(null)
        canvas.removeEventListener('pointermove', onMove)
        canvas.removeEventListener('pointerdown', onMove)
        canvas.removeEventListener('pointerleave', onLeave)
        canvas.removeEventListener('pointercancel', onLeave)
        canvas.removeEventListener('pointerup', onUp)
        geometry.dispose()
        material.dispose()
        renderer.dispose()
    }
}
