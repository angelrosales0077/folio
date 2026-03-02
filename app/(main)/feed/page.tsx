import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import ActivityItem from "@/components/feed/ActivityItem"

export const metadata = {
    title: "Feed — FOLIO",
}

export default async function FeedPage() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    // 1. Get users that the current user follows
    const { data: follows } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user.id)

    const followingIds = follows?.map((f) => f.following_id) ?? []

    // 2. Fetch recent activity from those users (max 30)
    let feedItems: any[] = []

    if (followingIds.length > 0) {
        const { data } = await supabase
            .from("activity_feed")
            .select(`
                id,
                type,
                payload,
                created_at,
                user_id,
                profiles!user_id (*)
            `)
            .in("user_id", followingIds)
            .order("created_at", { ascending: false })
            .limit(30)

        // Supabase returns an array for joins, or single item if 1-to-1. 
        // We'll normalize to single profile object
        if (data) {
            feedItems = data.map(item => ({
                ...item,
                profiles: Array.isArray(item.profiles) ? item.profiles[0] : item.profiles
            }))
        }
    }

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">Tu feed</h1>

            {followingIds.length === 0 ? (
                <div className="text-center py-16 border border-folio-border rounded-xl bg-white shadow-sm">
                    <p className="text-lg text-folio-muted mb-2">Tu feed está vacío</p>
                    <p className="text-sm text-folio-muted mb-6">
                        Seguí a otros lectores para ver su actividad acá.
                    </p>
                    <Button asChild className="bg-folio-fg text-white hover:bg-folio-fg/90">
                        <Link href="/explore">Descubrir lectores</Link>
                    </Button>
                </div>
            ) : feedItems.length === 0 ? (
                <div className="text-center py-16 border border-folio-border rounded-xl bg-white shadow-sm">
                    <p className="text-lg text-folio-muted mb-2">Aún no hay actividad reciente</p>
                    <p className="text-sm text-folio-muted">
                        Las personas que seguís no han registrado libros ni reseñas recientemente.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-2">
                    {feedItems.map((item) => (
                        <ActivityItem key={item.id} activity={item} />
                    ))}
                </div>
            )}
        </div>
    )
}
