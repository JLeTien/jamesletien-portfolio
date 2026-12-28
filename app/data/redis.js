import { createClient } from 'redis'

// The Redis database added to the project from Vercel's Storage tab, found through the REDIS_URL environment variable
// Vercel adds for it (KV_URL works too). It keeps my Spotify plays (plays.js), what was last read from Spotify
// (getSpotify.js) and the last films read from Letterboxd (lastCopy.js). Without one, `keeping` is false and nothing is kept.
const address = process.env.REDIS_URL ?? process.env.KV_URL
export const keeping = Boolean(address)

// One connection, opened the first time it's needed and reused while the server stays up. If it drops, it tries a
// few times to reconnect, then gives up, and the next call opens a new one. Commands sent while it's down fail at
// once rather than wait for it to come back.
let connection
const connect = () => connection ??= createClient({
    url: address,
    socket: { connectTimeout: 5000, reconnectStrategy: (tries) => tries >= 5 ? new Error('Could not reach the database') : Math.min(200 * 2 ** tries, 2000) },
    disableOfflineQueue: true,
})
    .on('error', (error) => console.error('The database:', error.message))
    .on('end', () => { connection = undefined })
    .connect()
    .catch((error) => { connection = undefined; throw Object.assign(error, { down: true }) })

// Gives up on what Redis hasn't answered in 5 seconds, so a slow database never holds the page up for long.
const inTime = (promise) => {
    let timer
    const late = new Promise((_, fail) => { timer = setTimeout(() => fail(Object.assign(new Error('The database took too long'), { down: true })), 5000) })
    return Promise.race([promise, late]).finally(() => clearTimeout(timer))
}

// Once the database can't be reached, or is too slow, it's left alone for half a minute: every call meanwhile fails
// at once, so a page that asks it many things isn't held up 5 seconds for each.
let downUntil = 0
const run = (send) => {
    if (Date.now() < downUntil) return Promise.reject(new Error('The database is down just now'))
    return inTime(connect().then((client) => {
        if (!client.isReady) throw Object.assign(new Error('The database is not connected'), { down: true })
        return send(client)
    })).catch((error) => {
        if (error.down) downUntil = Date.now() + 30 * 1000
        throw error
    })
}

// Send Redis commands together (they go down the connection in one go); returns each one's result.
export const redis = async (commands) => {
    if (commands.length === 0) return []
    return run((client) => Promise.all(commands.map((command) => client.sendCommand(command.map(String)))))
}

// Send Redis commands as one transaction: Redis carries out all of them or, if any can't be sent, none.
export const transaction = async (commands) => {
    if (commands.length === 0) return []
    return run((client) => {
        const multi = client.multi()
        for (const command of commands) multi.addCommand(command.map(String))
        return multi.exec()
    })
}
