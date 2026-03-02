import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import ShelfPageClient from "@/components/shelf/ShelfPageClient"

export const metadata = {
    title: "Mi Estante — FOLIO",
}

export default async function ShelfPage() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    const { data: entries } = await supabase
        .from("shelf_entries")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

    return <ShelfPageClient entries={entries ?? []} />
}
