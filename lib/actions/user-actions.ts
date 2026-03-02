"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function toggleFollow(targetUserId: string, isFollowing: boolean) {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return { error: "No autenticado" }
    }

    if (user.id === targetUserId) {
        return { error: "No podés seguirte a vos mismo" }
    }

    try {
        if (isFollowing) {
            // Unfollow
            const { error } = await supabase
                .from("follows")
                .delete()
                .match({ follower_id: user.id, following_id: targetUserId })

            if (error) throw error
        } else {
            // Follow
            const { error } = await supabase
                .from("follows")
                .insert({ follower_id: user.id, following_id: targetUserId })

            if (error) throw error
        }

        revalidatePath("/explore")
        revalidatePath("/[username]", "page")
        return { error: null }
    } catch (err: any) {
        return { error: err.message || "Error al actualizar follow" }
    }
}
