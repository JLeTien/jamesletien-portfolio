import { register } from 'node:module'

// Lets Node run the site's data code (app/data) on its own, for the tests: `next/cache` is swapped for a stand-in
// (test/next-cache.mjs), and imports written without `.js`, as Next allows, find their file.
register('./hooks.mjs', import.meta.url)
