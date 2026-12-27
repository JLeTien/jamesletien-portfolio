import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import exifr from 'exifr'

// Photos for the Photos page are read from /public/photos — drop a JPEG in and it appears.
// Folders give the country and trip: public/photos/Japan/Kyoto, spring 2025/temple-steps.jpg
// The title comes from the file name, the camera and date from the photo's EXIF
// (no EXIF, like a film scan, reads as 'Film'), and the colour from its dominant hue.
const root = path.join(process.cwd(), 'public', 'photos')
const extensions = ['.jpg', '.jpeg', '.png', '.webp']

// 'temple-steps.jpg' → 'Temple steps'
const titleFrom = (file) => {
    const name = path.parse(file).name.replace(/[-_]+/g, ' ').trim()
    return name.charAt(0).toUpperCase() + name.slice(1)
}

// Sorts an { r, g, b } colour into one of the swatches in photos.js.
const colourFrom = ({ r, g, b }) => {
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    const light = (max + min) / 510
    const saturation = max === min ? 0 : (max - min) / 255 / (1 - Math.abs(2 * light - 1))
    if (saturation < 0.15) return 'Mono'

    let hue
    if (max === r) hue = ((g - b) / (max - min) + 6) % 6
    else if (max === g) hue = (b - r) / (max - min) + 2
    else hue = (r - g) / (max - min) + 4
    hue *= 60

    if (hue < 70 || hue >= 330) return 'Warm'
    return hue < 170 ? 'Green' : 'Blue'
}

const readPhoto = async (country, trip, file) => {
    const filePath = path.join(root, country, trip, file)
    const image = sharp(filePath)
    const [{ width, height, orientation }, { dominant }, exif, blur] = await Promise.all([
        image.metadata(),
        image.stats(),
        readFile(filePath).then((buffer) => exifr.parse(buffer, ['Model', 'DateTimeOriginal'])).catch(() => null),
        sharp(filePath).rotate().resize(10).toBuffer(),
    ])
    // EXIF orientations 5–8 are rotated a quarter turn, so the stored size is sideways.
    const sideways = orientation >= 5

    return {
        src: `/photos/${[country, trip, file].map(encodeURIComponent).join('/')}`,
        width: sideways ? height : width,
        height: sideways ? width : height,
        blur: `data:image/png;base64,${blur.toString('base64')}`,
        title: titleFrom(file),
        country,
        trip,
        camera: exif?.Model ?? 'Film',
        colour: colourFrom(dominant),
        taken: exif?.DateTimeOriginal?.getTime() ?? 0,
    }
}

const foldersIn = async (dir) =>
    (await readdir(dir, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name)

// Every photo under /public/photos, newest first.
export async function getPhotos() {
    'use cache'
    // In development, a hard refresh (⌘⇧R) reads the folders again, so newly added photos show up. A short cacheLife
    // here would do the same on a plain refresh, but Next.js then can't prerender the page and flags it as an error.
    const reads = []
    for (const country of await foldersIn(root).catch(() => [])) {
        for (const trip of await foldersIn(path.join(root, country))) {
            for (const file of await readdir(path.join(root, country, trip))) {
                if (extensions.includes(path.extname(file).toLowerCase())) reads.push(readPhoto(country, trip, file))
            }
        }
    }
    return (await Promise.all(reads)).sort((a, b) => b.taken - a.taken)
}
