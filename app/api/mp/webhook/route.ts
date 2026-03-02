import { NextResponse } from "next/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { mp, Payment } from "@/lib/mercadopago"

export async function POST(req: Request) {
    try {
        const body = await req.json()

        // 1. MP sends 'payment' events
        if (body.type !== 'payment') {
            return NextResponse.json({ received: true }, { status: 200 })
        }

        const paymentId = body.data?.id
        if (!paymentId) {
            return NextResponse.json({ received: true }, { status: 200 })
        }

        // 2. Fetch the payment using our Server Access Token
        const paymentClient = new Payment(mp)
        const paymentData = await paymentClient.get({ id: paymentId })

        // 3. Verify status
        if (paymentData.status !== 'approved') {
            return NextResponse.json({ received: true }, { status: 200 })
        }

        // 4. Extract metadata
        const metadata = paymentData.metadata
        if (!metadata || !metadata.work_id || !metadata.buyer_id) {
            console.error("Missing critical MP metadata", metadata)
            return NextResponse.json({ received: true }, { status: 200 })
        }

        const { work_id, buyer_id } = metadata
        const amountPaid = paymentData.transaction_amount || 0

        // Bypass RLS using service role key since webhooks run anonymously
        const supabaseAdmin = createSupabaseClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        )

        // 5. Verify Idempotency
        const { data: existingPurchase } = await supabaseAdmin
            .from("purchases")
            .select("id")
            .eq("mp_payment_id", paymentId.toString())
            .single()

        if (existingPurchase) {
            return NextResponse.json({ received: true }, { status: 200 })
        }

        // 6. Insert into purchases
        const { error: purchaseError } = await supabaseAdmin
            .from("purchases")
            .insert({
                buyer_id: buyer_id,
                work_id: work_id,
                amount_paid: amountPaid,
                mp_payment_id: paymentId.toString()
            })

        if (purchaseError) {
            console.error("Error al registrar la compra en MP Webhook:", purchaseError)
            return NextResponse.json({ received: true }, { status: 200 })
        }

        // 7. Update activity_feed
        const { data: work } = await supabaseAdmin
            .from("works")
            .select("author_id, title")
            .eq("id", work_id)
            .single()

        if (work) {
            await supabaseAdmin
                .from("activity_feed")
                .insert({
                    user_id: work.author_id,
                    type: "purchased_work" as any,
                    payload: {
                        buyer_id: buyer_id,
                        work_id: work_id,
                        work_title: work.title,
                        amount: amountPaid
                    }
                })
        }

        return NextResponse.json({ received: true }, { status: 200 })

    } catch (error: any) {
        console.error("MP Webhook unexpected error:", error)
        // Always return 200 to acknowledge MP Notification
        return NextResponse.json({ received: true }, { status: 200 })
    }
}
