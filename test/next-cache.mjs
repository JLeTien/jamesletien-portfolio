// Stands in for next/cache in the tests. `'use cache'` is only a string outside Next, so nothing is cached; each
// cacheLife profile asked for is noted in `lives`, for tests to check.
export const lives = []
export const cacheLife = (profile) => { lives.push(profile) }
