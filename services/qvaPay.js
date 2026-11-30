// Consulta de la tasa P2P de QvaPay (USD -> CUP)

import { withCache } from '../lib/cache.js'

const QVAPAY_URL = 'https://api.qvapay.com/p2p/averages'
const CACHE_MS = 5 * 60 * 1000

export const qvaPayRates = withCache(async () => {
    const response = await fetch(QVAPAY_URL, {
        signal: AbortSignal.timeout(8000)
    })

    if (response.status === 429) {
        throw new Error('Limite de peticiones de QvaPay alcanzado')
    }

    if (!response.ok) {
        throw new Error(`QvaPay respondio con estado ${response.status}`)
    }

    const data = await response.json()
    const cup = data.BANK_CUP

    if (!cup || typeof cup !== 'object') {
        throw new Error('QvaPay no retorno datos para CUP')
    }

    if (!cup.count || !cup.average) {
        throw new Error('QvaPay no tiene operaciones recientes para CUP')
    }

    return {
        cup: cup.average,
        buy: cup.average_buy,
        sell: cup.average_sell,
        count: cup.count,
        window_hours: cup.window_hours
    }
}, CACHE_MS)