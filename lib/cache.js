// Cache en memoria con TTL para las consultas a fuentes externas

export function withCache(fn, ttlMs) {
    let cache = null

    return async function (...args) {
        if (cache && Date.now() - cache.at < ttlMs) {
            return cache.data
        }

        const data = await fn(...args)

        cache = { at: Date.now(), data }

        return data
    }
}
