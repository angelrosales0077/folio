import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database.types"

type DbActivityType = Database["public"]["Tables"]["activity_feed"]["Row"]["type"]

export interface ActivityPayload {
    title: string
    author?: string | null
    cover_url?: string | null
    slug?: string
}

/**
 * Inserts a new generic activity into the feed.
 */
export async function insertActivity(
    supabase: SupabaseClient<Database>,
    type: NonNullable<DbActivityType>,
    payload: ActivityPayload
) {
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) return { error: "No autenticado" }

    const { error } = await supabase.from("activity_feed").insert({
        user_id: user.id,
        type,
        payload: payload as any,
    } as any)

    return { error }
}
