"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import ReactMarkdown from "react-markdown"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { ArrowLeft } from "lucide-react"
import { generateReviewSlug } from "@/lib/utils/slugify"
import type { OpenLibraryBook } from "@/lib/open-library"

interface ReviewEditorProps {
    bookId: string | null
    initialBookData: OpenLibraryBook | null
    shelfEntryId: string | null
    username: string
}

export default function ReviewEditor({
    bookId,
    initialBookData,
    shelfEntryId,
    username,
}: ReviewEditorProps) {
    const router = useRouter()
    const supabase = createClient()

    // Form state
    const [bookTitle, setBookTitle] = useState(initialBookData?.title || "")
    const [content, setContent] = useState("")
    const [rating, setRating] = useState(0)
    const [isPublic, setIsPublic] = useState(true)

    // UI state
    const [isPreview, setIsPreview] = useState(false)
    const [saving, setSaving] = useState(false)

    const handleSave = async () => {
        if (!bookTitle.trim()) return
        if (!content.trim()) return

        setSaving(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const slug = generateReviewSlug(bookTitle, username)

            const { error } = await supabase.from("reviews").insert({
                user_id: user.id,
                shelf_entry_id: shelfEntryId,
                ol_work_id: bookId,
                title: bookTitle,
                slug: slug,
                content: content,
                is_public: isPublic,
            })

            if (error) throw error

            // TODO: implement toast
            router.push(`/review/${slug}`)

        } catch (error) {
            console.error("Error saving review:", error)
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-folio-bg">
            {/* Header / Toolbar minimalista */}
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-folio-border px-4 sm:px-8">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.back()}
                        className="text-folio-muted"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    {initialBookData ? (
                        <div className="hidden sm:block">
                            <p className="text-sm font-medium text-folio-fg">
                                {initialBookData.title}
                            </p>
                            <p className="text-xs text-folio-muted">
                                {initialBookData.author}
                            </p>
                        </div>
                    ) : (
                        <span className="text-sm font-medium text-folio-fg">Nueva Reseña</span>
                    )}
                </div>

                <div className="flex items-center gap-6">
                    {/* Rating selector */}
                    <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className="text-2xl transition-transform hover:scale-110"
                            >
                                <span className={star <= rating ? "text-amber-500" : "text-folio-border"}>
                                    ★
                                </span>
                            </button>
                        ))}
                    </div>

                    {/* Status switch */}
                    <div className="flex items-center gap-2">
                        <Label htmlFor="public-toggle" className="text-sm font-medium">
                            {isPublic ? "Publicar" : "Borrador"}
                        </Label>
                        <Switch
                            id="public-toggle"
                            checked={isPublic}
                            onCheckedChange={setIsPublic}
                        />
                    </div>

                    <Button
                        onClick={handleSave}
                        disabled={saving || !content.trim()}
                        className="bg-folio-accent text-white"
                    >
                        {saving ? "Guardando..." : "Guardar"}
                    </Button>
                </div>
            </header>

            {/* Editor Area */}
            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col p-6 sm:p-12 overflow-y-auto">
                {/* Campo para el título del libro reseñado si no hay initialBookData */}
                {!initialBookData && (
                    <input
                        type="text"
                        placeholder="Título del libro a reseñar"
                        value={bookTitle}
                        onChange={(e) => setBookTitle(e.target.value)}
                        className="mb-8 w-full bg-transparent font-serif text-4xl font-bold text-folio-fg placeholder:text-folio-border focus:outline-none"
                    />
                )}

                <div className="mb-4 flex gap-4 border-b border-folio-border pb-2">
                    <button
                        className={`text-sm font-medium ${!isPreview ? "text-folio-fg" : "text-folio-muted"}`}
                        onClick={() => setIsPreview(false)}
                    >
                        Escribir
                    </button>
                    <button
                        className={`text-sm font-medium ${isPreview ? "text-folio-fg" : "text-folio-muted"}`}
                        onClick={() => setIsPreview(true)}
                    >
                        Previsualizar
                    </button>
                </div>

                {!isPreview ? (
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Escribí tu reseña acá... Podés usar Markdown."
                        className="min-h-[50vh] w-full resize-none bg-transparent text-lg leading-relaxed text-folio-fg placeholder:text-folio-muted focus:outline-none"
                    />
                ) : (
                    <div className="prose prose-stone prose-lg max-w-none text-folio-fg">
                        {content ? (
                            <ReactMarkdown>{content}</ReactMarkdown>
                        ) : (
                            <p className="italic text-folio-muted">Nada para mostrar todavía.</p>
                        )}
                    </div>
                )}
            </main>
        </div>
    )
}
