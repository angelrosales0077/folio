import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { MP_CLIENT_ID } from "@/lib/mercadopago"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

export async function GET(req: Request) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return NextResponse.redirect(new URL("/login", req.url))
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("mp_connected")
        .eq("id", user.id)
        .single()

    if (profile?.mp_connected) {
        return NextResponse.redirect(new URL("/dashboard/settings?mp=already_connected", req.url))
    }

    const authUrl =
        `https://auth.mercadopago.com.ar/authorization` +
        `?client_id=${MP_CLIENT_ID}` +
        `&response_type=code` +
        `&platform_id=mp` +
        `&redirect_uri=${APP_URL}/api/mp/connect/callback`

    return NextResponse.redirect(authUrl)
}
