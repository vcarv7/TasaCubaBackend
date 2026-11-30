// Consulta de la Tasa del Banco Central de Cuba (BCC)

import { withCache } from '../lib/cache.js'

const BCC_URL = 'https://api.bc.gob.cu/v1/tasas-de-cambio/activas'
const CACHE_MS = 15 * 60 * 1000

export const bccRated = withCache(async () => {
    const response = await fetch(BCC_URL, {
        signal: AbortSignal.timeout(8000)
    })

    if (!response.ok) {
        throw new Error(`BCC respondio con estado ${response.status}`)
    }

    const data = await response.json()

    if (!Array.isArray(data.tasas)) {
        throw new Error('Respuesta inesperada del BCC')
    }

    const usdRate = data.tasas.find(
        (item) => item.codigoMoneda === 'USD'
    )

    if (!usdRate) {
        throw new Error('El BCC no retorno tasa para USD')
    }

    return {
        valueTasaEspecial: usdRate.tasaEspecial,
        valueTasaOficial: usdRate.tasaOficial,
        valueTasaPublica: usdRate.tasaPublica
    }
}, CACHE_MS)
