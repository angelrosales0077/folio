import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { MercadoPagoConfig, Preference } from "mercadopago"
import { MP_CLIENT_ID } from "@/lib/mercadopago"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { work_id, amount } = body

        if (!work_id || !amount) {
            return NextResponse.json({ error: "Faltan parámetros requeridos" }, { status: 400 })
        }

        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 })
        }

        // 1. Verify that the work exists and is published
        const { data: work } = await supabase
            .from("works")
            .select("title, description, author_id, status, slug")
            .eq("id", work_id)
            .single()

        if (!work) {
            return NextResponse.json({ error: "Obra no encontrada" }, { status: 404 })
        }

        if (work.status !== 'published') {
            return NextResponse.json({ error: "Esta obra no está publicada" }, { status: 400 })
        }

        // 2. Verify that the buyer hasn't already bought it
        const { data: existingPurchase } = await supabase
            .from("purchases")
            .select("id")
            .eq("buyer_id", user.id)
            .eq("work_id", work_id)
            .single()

        if (existingPurchase) {
            return NextResponse.json({ error: "Ya posees esta obra" }, { status: 400 })
        }

        // 3. Get Author's MercadoPago Account Token and Pro status
        const { data: authorProfile } = await supabase
            .from("profiles")
            .select("mp_access_token, mp_connected, is_pro")
            .eq("id", work.author_id)
            .single()

        if (!authorProfile || !authorProfile.mp_connected || !authorProfile.mp_access_token) {
            return NextResponse.json({ error: "El autor no configuró su cuenta de pagos" }, { status: 400 })
        }

        // 4. Calculate FOLIO fee
        const commissionPercent = authorProfile.is_pro ? 8 : 12
        const folioFee = Math.round(amount * commissionPercent / 100)

        // 5. Build MP Preference using the AUTHOR'S token
        const authorMp = new MercadoPagoConfig({
            accessToken: authorProfile.mp_access_token
        })
        const preference = new Preference(authorMp)

        const response = await preference.create({
            body: {
                items: [{
                    id: work_id,
                    title: work.title,
                    description: work.description?.slice(0, 255),
                    quantity: 1,
                    unit_price: amount,
                    currency_id: 'ARS'
                }],
                marketplace: MP_CLIENT_ID, // Use MP_CLIENT_ID so MP registers it as our platform split
                marketplace_fee: folioFee,
                payer: {
                    email: user.email
                },
                back_urls: {
                    success: `${APP_URL}/work/${work.slug}?purchase=success`,
                    failure: `${APP_URL}/work/${work.slug}?purchase=failed`,
                    pending: `${APP_URL}/work/${work.slug}?purchase=pending`
                },
                auto_return: 'approved',
                notification_url: `${APP_URL}/api/mp/webhook`,
                metadata: {
                    work_id: work_id,
                    buyer_id: user.id,
                    author_id: work.author_id,
                    amount: amount.toString()
                }
            }
        })

        return NextResponse.json({ init_point: response.init_point })

    } catch (error: any) {
        console.error("MercadoPago Checkout Error:", error)
        return NextResponse.json({ error: error.message || "Error al crear la sesión de pago" }, { status: 500 })
    }
}
