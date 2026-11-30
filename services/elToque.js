// Consulta de la TRMI del mercado informal (elTOQUE)

const ELTOQUE_URL = 'https://tasas.eltoque.com/v1/trmi'

const CACHE_MS = 5 * 60 * 1000 // 5 minutos

let cache = null

export async function elToqueRates() {
    
    if (cache && Date.now() - cache.at < CACHE_MS) {
        return cache.data
    }

    const token = process.env.ELTOQUE_API_TOKEN

    if (!token) {
        throw new Error('Falta ELTOQUE_API_TOKEN en el entorno')
    }

    const response = await fetch(ELTOQUE_URL, {
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: '*/*'
        }
    })

    if (response.status === 401 || response.status === 422) {
        throw new Error('Token de elTOQUE invalido o ausente')
    }

    if (response.status === 429) {
        throw new Error('Limite de peticiones de elTOQUE alcanzado')
    }

    if (!response.ok) {
        throw new Error(`elTOQUE respondio con estado ${response.status}`)
    }

    const data = await response.json()
    const tasas = data.tasas

    if (!tasas || typeof tasas !== 'object') {
        throw new Error('Respuesta inesperada de elTOQUE')
    }

    const resultado = {
        usd: tasas.USD ?? null,
        eur: tasas.ECU ?? null, // elTOQUE usa "ECU" para el euro
        mlc: tasas.MLC ?? null
    }

    cache = { at: Date.now(), data: resultado }

    return resultado
}
