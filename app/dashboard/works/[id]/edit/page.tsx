import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import WorkEditor from "@/components/works/WorkEditor"
import type { Work, Chapter } from "@/types/database.types"

interface EditWorkPageProps {
    params: Promise<{ id: string }>
}

export default async function EditWorkPage({ params }: EditWorkPageProps) {
    const { id } = await params
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    // Fetch work
    const { data: work } = await supabase
        .from("works")
        .select("*")
        .eq("id", id)
        .eq("author_id", user.id)
        .single()

    if (!work) {
        notFound()
    }

    // Fetch chapters if type is novel or if we just want them
    const { data: chapters } = await supabase
        .from("chapters")
        .select("*")
        .eq("work_id", id)
        .order("chapter_number", { ascending: true })

    return (
        <div className="h-[calc(100vh-3.5rem)] w-full"> {/* Adjust height for navbar */}
            <WorkEditor
                initialWork={work as Work}
                initialChapters={(chapters || []) as Chapter[]}
            />
        </div>
    )
}
