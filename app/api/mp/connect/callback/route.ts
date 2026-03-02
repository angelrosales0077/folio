import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { MP_CLIENT_ID, MP_CLIENT_SECRET } from "@/lib/mercadopago"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

export async function GET(req: Request) {
    const url = new URL(req.url)
    const code = url.searchParams.get("code")

    if (!code) {
        return NextResponse.redirect(new URL("/dashboard/settings?mp=error", req.url))
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return NextResponse.redirect(new URL("/login", req.url))
    }

    try {
        const response = await fetch("https://api.mercadopago.com/oauth/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                client_id: MP_CLIENT_ID,
                client_secret: MP_CLIENT_SECRET,
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: `${APP_URL}/api/mp/connect/callback`
            })
        })

        const data = await response.json()

        if (!response.ok) {
            console.error("MP Token Exchange Error:", data)
            return NextResponse.redirect(new URL("/dashboard/settings?mp=error", req.url))
        }

        // Save tokens to profile
        const { error: updateError } = await supabase
            .from("profiles")
            .update({
                mp_access_token: data.access_token,
                mp_refresh_token: data.refresh_token,
                mp_user_id: data.user_id.toString(),
                mp_connected: true
            })
            .eq("id", user.id)

        if (updateError) {
            console.error("DB Update error:", updateError)
            return NextResponse.redirect(new URL("/dashboard/settings?mp=db_error", req.url))
        }

        return NextResponse.redirect(new URL("/dashboard/settings?mp=success", req.url))

    } catch (error) {
        console.error("MP Oauth Fetch Error:", error)
        return NextResponse.redirect(new URL("/dashboard/settings?mp=error", req.url))
    }
}
