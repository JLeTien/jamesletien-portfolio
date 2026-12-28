// Node module hooks for the tests (see setup.mjs).
export async function resolve(specifier, context, next) {
    if (specifier === 'next/cache') return { url: new URL('./next-cache.mjs', import.meta.url).href, shortCircuit: true }
    if (/^\.\.?\//.test(specifier) && !/\.[cm]?[jt]sx?$/.test(specifier)) {
        try {
            return await next(`${specifier}.js`, context)
        } catch {
            // not a .js file: resolve it as written
        }
    }
    return next(specifier, context)
}
