import { MercadoPagoConfig, Preference, Payment, OAuth } from 'mercadopago'

export const mp = new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN || '',
})

export { Preference, Payment, OAuth }

export const MP_CLIENT_ID = process.env.MP_CLIENT_ID || ''
export const MP_CLIENT_SECRET = process.env.MP_CLIENT_SECRET || ''
