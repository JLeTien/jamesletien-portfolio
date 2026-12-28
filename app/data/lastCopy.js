import { keeping, redis } from './redis'

// The last list read from Letterboxd is kept in Redis (redis.js), so when Letterboxd can't be reached the page shows
// that rather than nothing. Without Redis, nothing is kept and a failed read still shows an empty list.
const key = (name) => `letterboxd:${name}`

// Keep `list` as the last good copy of `name`. A list that's empty isn't kept, so it never replaces a good one.
export async function keepCopy(name, list) {
    if (!keeping || list.length === 0) return
    await redis([['SET', key(name), JSON.stringify(list)]]).catch(() => {})
}

// The last good copy of `name`, or [] when there isn't one (or Redis can't be reached).
export async function lastCopy(name) {
    if (!keeping) return []
    const [json] = await redis([['GET', key(name)]]).catch(() => [null])
    try {
        return json ? JSON.parse(json) : []
    } catch {
        return []
    }
}
