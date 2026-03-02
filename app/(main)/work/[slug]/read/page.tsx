import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { createClient } from "@/lib/supabase/server"
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react"

interface ReadWorkPageProps {
    params: Promise<{ slug: string }>
    searchParams: Promise<{ chapter?: string }>
}

export default async function ReadWorkPage({ params, searchParams }: ReadWorkPageProps) {
    const { slug } = await params
    const { chapter } = await searchParams

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    // 1. Fetch work
    const { data: work } = await supabase
        .from("works")
        .select("*")
        .eq("slug", slug)
        .single()

    if (!work) {
        notFound()
    }

    // 2. Increment view count (if not author)
    if (user?.id !== work.author_id) {
        supabase.rpc("increment_work_view_count", { p_slug: slug }).then()
    }

    // 3. Verify access globally for the app
    let hasAccess = false
    if (work.price_type === 'free' || user?.id === work.author_id) {
        hasAccess = true
    } else if (user) {
        const { data: purchase } = await supabase
            .from("purchases")
            .select("id")
            .eq("buyer_id", user.id)
            .eq("work_id", work.id)
            .single()

        if (purchase) {
            hasAccess = true
        }
    }

    if (!hasAccess) {
        if (!user) {
            redirect(`/login?redirect=/work/${slug}/read`)
        }
        redirect(`/work/${slug}`)
    }

    // 4. Fetch content (either works.content or chapters.content)
    let contentToRender = ""
    let chapterTitle = null
    let prevChapter = null
    let nextChapter = null

    if (work.type === "novel") {
        // Fetch all chapters to build navigation
        const { data: chapters } = await supabase
            .from("chapters")
            .select("id, chapter_number, title, content")
            .eq("work_id", work.id)
            .order("chapter_number", { ascending: true })

        if (chapters && chapters.length > 0) {
            // Find current chapter
            const reqChapter = chapter ? parseInt(chapter) : 1
            const currentChapterIndex = chapters.findIndex(c => c.chapter_number === reqChapter)

            const currentChapter = currentChapterIndex !== -1
                ? chapters[currentChapterIndex]
                : chapters[0] // fallback to first chapter if invalid

            if (currentChapter) {
                contentToRender = currentChapter.content
                chapterTitle = currentChapter.title || `Capítulo ${currentChapter.chapter_number}`

                if (currentChapterIndex > 0) {
                    prevChapter = chapters[currentChapterIndex - 1].chapter_number
                }
                if (currentChapterIndex < chapters.length - 1) {
                    nextChapter = chapters[currentChapterIndex + 1].chapter_number
                }
            }
        } else {
            contentToRender = "_No hay capítulos publicados en esta obra todavía._"
        }
    } else {
        contentToRender = work.content || ""
    }

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-folio-bg">
            {/* Header flotante */}
            <header className="sticky top-0 z-10 w-full bg-folio-bg/90 py-4 px-6 backdrop-blur supports-[backdrop-filter]:bg-folio-bg/60">
                <Link
                    href={`/work/${slug}`}
                    className="group flex w-fit items-center gap-2 text-sm font-medium text-folio-muted transition-colors hover:text-folio-fg"
                >
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                    Volver a la obra
                </Link>
            </header>

            {/* Render del contenido */}
            <main className="mx-auto flex w-full max-w-[680px] flex-col px-6 py-12 sm:px-0 pb-32">
                <div className="mb-16 text-center">
                    <h1 className="font-serif text-3xl sm:text-4xl font-bold text-folio-fg/40 leading-tight">
                        {work.title}
                    </h1>
                    {chapterTitle && (
                        <h2 className="mt-4 font-serif text-2xl font-medium text-folio-fg">
                            {chapterTitle}
                        </h2>
                    )}
                </div>

                <div
                    className="prose prose-stone prose-lg max-w-none text-folio-fg prose-p:font-serif prose-p:text-[18px] prose-p:leading-[1.8] prose-headings:font-serif"
                >
                    {contentToRender ? (
                        <ReactMarkdown>{contentToRender}</ReactMarkdown>
                    ) : (
                        <p className="italic text-folio-muted font-sans text-center">
                            (Obra sin contenido)
                        </p>
                    )}
                </div>

                {/* Navegación de capítulos (solo novela) */}
                {work.type === "novel" && (prevChapter || nextChapter) && (
                    <div className="mt-20 flex items-center justify-between border-t border-folio-border pt-8">
                        {prevChapter ? (
                            <Link
                                href={`/work/${slug}/read?chapter=${prevChapter}`}
                                className="flex items-center gap-2 group text-folio-muted hover:text-folio-fg transition-colors"
                            >
                                <ChevronLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                                <span className="font-serif">Capítulo anterior</span>
                            </Link>
                        ) : <div />}

                        {nextChapter && (
                            <Link
                                href={`/work/${slug}/read?chapter=${nextChapter}`}
                                className="flex items-center gap-2 group text-folio-muted hover:text-folio-fg transition-colors"
                            >
                                <span className="font-serif">Capítulo siguiente</span>
                                <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                            </Link>
                        )}
                    </div>
                )}
            </main>
        </div>
    )
}
