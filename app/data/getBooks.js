import path from 'node:path'
import sharp from 'sharp'
import { books } from './home'

// The books from home.js, with each cover's size and a spine colour taken from its dominant colour.
// Set `spine` on a book in home.js to choose its spine colour yourself.

const hex = ({ r, g, b }) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`

// Dark ink on light spines, light text on dark ones.
const textOn = (colour) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#1d1d1f' : '#f5f5f7'
}

const readBook = async (book) => {
    if (!book.cover) {
        const spine = book.spine ?? '#e8e8ed'
        return { ...book, width: 2, height: 3, spine, spineText: textOn(spine) }
    }
    try {
        const image = sharp(path.join(process.cwd(), 'public', book.cover))
        const [{ width, height }, { dominant }] = await Promise.all([image.metadata(), image.stats()])
        const spine = book.spine ?? hex(dominant)
        return { ...book, width, height, spine, spineText: textOn(spine) }
    } catch {
        // a cover path that doesn't lead to an image (say, a typo in the editor) shows a blank cover, not a broken build
        return readBook({ ...book, cover: undefined })
    }
}

// Finished books first, then the ones on the go, then the ones still to read; list order is kept within each.
const stage = (book) => (book.read ? 0 : book.tbr ? 2 : 1)

// Cached with the default lifetime so the page can still be prerendered. Pointing a book at a new cover
// means editing home.js, which refreshes this.
export async function getBooks() {
    'use cache'
    const read = await Promise.all(books.map(readBook))
    return read.sort((a, b) => stage(a) - stage(b))
}
