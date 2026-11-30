import dotenv from 'dotenv';
dotenv.config({ quiet: true })

import express from 'express';
import { bccRated } from './services/bancoCentral.js'
import { elToqueRates } from './services/elToque.js'
import { qvaPayRates } from './services/qvaPay.js'

const app = express()
const PORT = process.env.PORT || 3000

app.get('/', (req, res) => {
    res.json({
        name: 'TasaCuba API',
        status: 'ok',
        endpoints: {
            health: '/api/health',
            rates: '/api/rates'
        }
    })
})

// Endpoind de Prueba: responde un JSON simple

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Tasa backend funcionado' })
})

app.get('/api/rates', async (req, res) => {
    const result = {
        updated_at: new Date().toISOString(),
        rates: {
            eltoque: null,
            qvapay: null,
            bcc: null
        },
        sources_status: {
            eltoque: 'pending',
            qvapay: 'pending',
            bcc: 'pending'
        }
    }

    try {
        const bcc = await bccRated();
        result.rates.bcc = bcc
        result.sources_status.bcc = 'ok'
    } catch (error) {
        console.error('Error BCC:', error.message)
        result.sources_status.bcc = 'error'
    }

    try {
        const eltoque = await elToqueRates();
        result.rates.eltoque = eltoque
        result.sources_status.eltoque = 'ok'
    } catch (error) {
        console.error('Error elTOQUE:', error.message)
        result.sources_status.eltoque = 'error'
    }

    try {
        const qvapay = await qvaPayRates();
        result.rates.qvapay = qvapay
        result.sources_status.qvapay = 'ok'
    } catch (error) {
        console.error('Error QvaPay:', error.message)
        result.sources_status.qvapay = 'error'
    }

    res.json(result)
})

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`)
})
