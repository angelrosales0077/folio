import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import ReviewEditor from "@/components/reviews/ReviewEditor"

interface NewReviewPageProps {
    searchParams: Promise<{ bookId?: string }>
}

export default async function NewReviewPage({ searchParams }: NewReviewPageProps) {
    const { bookId } = await searchParams
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .single()

    if (!profile) {
        redirect("/login")
    }

    let initialBookData = null
    let shelfEntryId = null

    if (bookId) {
        // Try finding it in the user's shelf
        const { data: shelfEntry } = await supabase
            .from("shelf_entries")
            .select("*")
            .eq("user_id", user.id)
            .eq("ol_work_id", bookId)
            .single()

        if (shelfEntry) {
            initialBookData = {
                ol_work_id: shelfEntry.ol_work_id,
                title: shelfEntry.title,
                author: shelfEntry.author,
                cover_url: shelfEntry.cover_url,
            }
            shelfEntryId = shelfEntry.id
        } else {
            // Not in shelf; could try fetching from OpenLibrary or let them type it themselves.
            // For now, if provided an ol_work_id, let them fetch/type it inside or we can just leave it null.
            // The prompt says "Si no está, permite escribir la reseña igual".
            // Since it's a minimal editor, it will let them enter title via free-text if nothing is populated.
            // But we already set ReviewEditor to just need initialBookData to lock it.
        }
    }

    return (
        <ReviewEditor
            bookId={bookId || null}
            initialBookData={initialBookData}
            shelfEntryId={shelfEntryId}
            username={profile.username}
        />
    )
}
