import { createClient } from 'redis'

// The Redis database added to the project from Vercel's Storage tab, found through the REDIS_URL environment variable
// Vercel adds for it (KV_URL works too). It keeps my Spotify plays (plays.js) and what was last read from Spotify
// (getSpotify.js). Without one, `keeping` is false and nothing is kept.
const address = process.env.REDIS_URL ?? process.env.KV_URL
export const keeping = Boolean(address)

// One connection, opened the first time it's needed and reused while the server stays up (it reconnects by itself
// if dropped). If it can't open, the next call tries again.
let connection
const connect = () => connection ??= createClient({ url: address, socket: { connectTimeout: 5000 } })
    .on('error', (error) => console.error('The database:', error.message))
    .connect()
    .catch((error) => { connection = undefined; throw error })

// Send Redis commands together (they go down the connection in one go); returns each one's result.
export const redis = async (commands) => {
    if (commands.length === 0) return []
    const client = await connect()
    return Promise.all(commands.map((command) => client.sendCommand(command.map(String))))
}
