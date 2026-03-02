import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export default async function DashboardPage() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("username, display_name")
        .eq("id", user.id)
        .single()

    return (
        <div>
            <h1 className="text-2xl font-bold">
                Bienvenido, {profile?.display_name ?? profile?.username ?? "usuario"} 👋
            </h1>
            <p className="mt-2 text-folio-muted">
                Este es tu panel de control. Desde acá podés gestionar tu estante, reseñas y obras.
            </p>
        </div>
    )
}
