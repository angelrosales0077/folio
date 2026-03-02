"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { insertActivity } from "@/lib/activity"

interface AddBookInput {
    ol_work_id: string
    title: string
    author: string | null
    cover_url: string | null
    status: "read" | "reading" | "want_to_read" | "abandoned"
    rating: number | null
    private_notes: string | null
}

export async function addBookToShelf(input: AddBookInput) {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return { error: "No autenticado" }
    }

    const { error } = await supabase.from("shelf_entries").insert({
        user_id: user.id, // ← user_id viene del servidor, no del cliente
        ol_work_id: input.ol_work_id,
        title: input.title,
        author: input.author,
        cover_url: input.cover_url,
        status: input.status,
        rating: input.rating,
        private_notes: input.private_notes,
    })

    if (error) {
        return { error: error.message }
    }

    // Trigger activity event
    let activityType: "added_to_shelf" | "started_book" | "finished_book" = "added_to_shelf"
    if (input.status === "reading") activityType = "started_book"
    if (input.status === "read") activityType = "finished_book"

    await insertActivity(supabase, activityType, {
        title: input.title,
        author: input.author,
        cover_url: input.cover_url,
    })

    revalidatePath("/dashboard/shelf")
    return { error: null }
}
