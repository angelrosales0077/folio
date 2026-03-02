"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import ReactMarkdown from "react-markdown"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Plus, ArrowLeft, CheckCircle2, Loader2, Save } from "lucide-react"
import type { Work, Chapter } from "@/types/database.types"

interface WorkEditorProps {
    initialWork: Work
    initialChapters: Chapter[]
}

export default function WorkEditor({ initialWork, initialChapters }: WorkEditorProps) {
    const router = useRouter()
    const supabase = createClient()

    const [work, setWork] = useState<Work>(initialWork)
    const [chapters, setChapters] = useState<Chapter[]>(initialChapters)
    const [activeChapterId, setActiveChapterId] = useState<string | null>(
        initialWork.type === "novel" && initialChapters.length > 0 ? initialChapters[0].id : null
    )

    // Editor State
    const [content, setContent] = useState(() => {
        if (initialWork.type === "novel") {
            const firstChapter = initialChapters.find(c => c.id === activeChapterId)
            return firstChapter?.content || ""
        }
        return initialWork.content || ""
    })
    const [isPreview, setIsPreview] = useState(false)
    const [saveStatus, setSaveStatus] = useState<"guardado" | "guardando" | "editando">("guardado")

    // Metadata Editing State
    const [title, setTitle] = useState(initialWork.title)
    const [description, setDescription] = useState(initialWork.description || "")
    const [price, setPrice] = useState(initialWork.price_amount)
    const [isSavingMeta, setIsSavingMeta] = useState(false)

    // Debounce Save Refs
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const contentRef = useRef(content)

    // Update ref when content changes
    useEffect(() => {
        contentRef.current = content
    }, [content])

    // Load content when changing chapters
    useEffect(() => {
        if (work.type === "novel" && activeChapterId) {
            const chap = chapters.find(c => c.id === activeChapterId)
            if (chap) {
                setContent(chap.content)
                setSaveStatus("guardado")
            }
        }
    }, [activeChapterId, chapters, work.type])

    // Auto-save logic
    useEffect(() => {
        const handleAutoSave = async () => {
            const currentContent = contentRef.current
            setSaveStatus("guardando")

            if (work.type === "novel" && activeChapterId) {
                const { error } = await supabase
                    .from("chapters")
                    .update({ content: currentContent })
                    .eq("id", activeChapterId)

                if (!error) {
                    setChapters(prev => prev.map(c => c.id === activeChapterId ? { ...c, content: currentContent } : c))
                }
            } else {
                const { error } = await supabase
                    .from("works")
                    .update({ content: currentContent })
                    .eq("id", work.id)

                if (!error) {
                    setWork(prev => ({ ...prev, content: currentContent }))
                }
            }
            setSaveStatus("guardado")
        }

        if (saveStatus === "editando") {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
            saveTimeoutRef.current = setTimeout(() => {
                handleAutoSave()
            }, 3000) // Auto-save after 3 seconds of inactivity
        }

        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
        }
    }, [saveStatus, content, activeChapterId, work.id, work.type, supabase])

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setContent(e.target.value)
        setSaveStatus("editando")
    }

    const handleManualSave = () => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
        setSaveStatus("editando")
        // The effect will catch this immediately (well, after 3s actually. Let's do a direct save instead)
    }

    const forceSave = async () => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
        setSaveStatus("guardando")

        if (work.type === "novel" && activeChapterId) {
            const { error } = await supabase
                .from("chapters")
                .update({ content })
                .eq("id", activeChapterId)

            if (!error) {
                setChapters(prev => prev.map(c => c.id === activeChapterId ? { ...c, content } : c))
            }
        } else {
            const { error } = await supabase
                .from("works")
                .update({ content })
                .eq("id", work.id)

            if (!error) {
                setWork(prev => ({ ...prev, content }))
            }
        }
        setSaveStatus("guardado")
    }

    const handleToggleStatus = async () => {
        const newStatus = work.status === "published" ? "draft" : "published"
        const updateData = {
            status: newStatus as "published" | "draft",
            published_at: newStatus === "published" ? new Date().toISOString() : null
        }

        const { error } = await supabase
            .from("works")
            .update(updateData)
            .eq("id", work.id)

        if (!error) {
            setWork(prev => ({ ...prev, ...updateData }))
        }
    }

    const handleSaveMetadata = async () => {
        setIsSavingMeta(true)
        const { error } = await supabase
            .from("works")
            .update({
                title,
                description,
                price_amount: price
            })
            .eq("id", work.id)

        if (!error) {
            setWork(prev => ({ ...prev, title, description, price_amount: price }))
            // Si estuviéramos guardando precio, lo agregaríamos acá
        }
        setIsSavingMeta(false)
    }

    const handleAddChapter = async () => {
        const newNumber = chapters.length + 1
        const { data, error } = await supabase
            .from("chapters")
            .insert({
                work_id: work.id,
                chapter_number: newNumber,
                title: `Capítulo ${newNumber}`,
                content: ""
            })
            .select()
            .single()

        if (data && !error) {
            setChapters(prev => [...prev, data as Chapter])
            setActiveChapterId(data.id)
        }
    }

    return (
        <div className="flex h-full w-full bg-folio-bg text-folio-fg overflow-hidden relative">
            {/* Split layout */}

            {/* Left Panel: Metadata & Chapters */}
            <aside className="w-[30%] min-w-[300px] border-r border-folio-border bg-white p-6 overflow-y-auto hidden md:flex flex-col gap-8 shadow-sm relative z-10">
                <Button variant="ghost" className="w-fit gap-2 -ml-2 text-folio-muted hover:text-folio-fg" onClick={() => router.push("/dashboard/works")}>
                    <ArrowLeft className="h-4 w-4" /> Volver
                </Button>

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-xl font-bold">Metadata</h2>
                        <span className={`text-xs px-2 py-1 rounded-full ${work.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {work.status === 'published' ? 'Publicada' : 'Borrador'}
                        </span>
                    </div>

                    <div className="space-y-3">
                        <div>
                            <label className="text-xs font-medium text-folio-muted">Título</label>
                            <Input value={title} onChange={e => setTitle(e.target.value)} className="mt-1" />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-folio-muted">Descripción</label>
                            <Textarea
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                className="mt-1 resize-none"
                                rows={3}
                            />
                        </div>
                        {work.price_type === 'fixed' && (
                            <div>
                                <label className="text-xs font-medium text-folio-muted">Precio ($)</label>
                                <Input type="number" step="0.01" value={price} onChange={e => setPrice(parseFloat(e.target.value))} className="mt-1" />
                            </div>
                        )}
                        <Button
                            className="w-full bg-folio-accent text-white"
                            onClick={handleSaveMetadata}
                            disabled={isSavingMeta}
                        >
                            {isSavingMeta ? "Guardando..." : "Guardar Metadata"}
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={handleToggleStatus}
                        >
                            {work.status === "published" ? "Despublicar obra" : "Publicar obra"}
                        </Button>
                    </div>
                </div>

                {work.type === "novel" && (
                    <div className="space-y-4 flex-1">
                        <div className="flex items-center justify-between border-b border-folio-border pb-2">
                            <h2 className="font-serif text-xl font-bold">Capítulos</h2>
                            <Button variant="ghost" size="sm" onClick={handleAddChapter} className="h-8 text-folio-accent">
                                <Plus className="h-4 w-4 mr-1" /> Agregar
                            </Button>
                        </div>

                        <div className="flex flex-col gap-1">
                            {chapters.map(chapter => (
                                <button
                                    key={chapter.id}
                                    onClick={() => setActiveChapterId(chapter.id)}
                                    className={`text-left px-3 py-2 rounded-md transition-colors text-sm font-medium ${activeChapterId === chapter.id
                                            ? "bg-folio-border/50 text-folio-fg"
                                            : "text-folio-muted hover:bg-folio-border/20"
                                        }`}
                                >
                                    {chapter.title || `Capítulo ${chapter.chapter_number}`}
                                </button>
                            ))}
                            {chapters.length === 0 && (
                                <p className="text-sm text-folio-muted italic text-center py-4">
                                    No hay capítulos todavía.
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </aside>

            {/* Right Panel: Editor */}
            <main className="flex-1 flex flex-col min-w-0 bg-folio-bg">
                {/* Editor Header */}
                <header className="flex h-12 shrink-0 items-center justify-between px-6 border-b border-folio-border/50">
                    <div className="flex items-center gap-4">
                        <div className="flex gap-2 bg-folio-border/30 rounded-lg p-1">
                            <button
                                className={`text-xs font-medium px-3 py-1 rounded-md transition-colors ${!isPreview ? "bg-white shadow-sm text-folio-fg" : "text-folio-muted"}`}
                                onClick={() => setIsPreview(false)}
                            >
                                Escribir
                            </button>
                            <button
                                className={`text-xs font-medium px-3 py-1 rounded-md transition-colors ${isPreview ? "bg-white shadow-sm text-folio-fg" : "text-folio-muted"}`}
                                onClick={() => setIsPreview(true)}
                            >
                                Previsualizar
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-xs text-folio-muted">
                            {saveStatus === 'guardando' && <><Loader2 className="h-3 w-3 animate-spin" /> Guardando...</>}
                            {saveStatus === 'editando' && <><span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> Editando</>}
                            {saveStatus === 'guardado' && <><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Guardado</>}
                        </div>
                        <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={forceSave}>
                            <Save className="h-3 w-3" /> <span className="sr-only sm:not-sr-only">Guardar ahora</span>
                        </Button>
                    </div>
                </header>

                {/* Editor Content Area */}
                <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-16">
                    <div className="mx-auto w-full max-w-3xl h-full flex flex-col">
                        {work.type === "novel" && (
                            <h2 className="mb-6 font-serif text-3xl font-bold text-folio-fg/50 outline-none"
                                contentEditable
                                suppressContentEditableWarning
                                onBlur={async (e) => {
                                    if (activeChapterId) {
                                        const newTitle = e.currentTarget.textContent || ""
                                        await supabase.from("chapters").update({ title: newTitle }).eq("id", activeChapterId)
                                        setChapters(prev => prev.map(c => c.id === activeChapterId ? { ...c, title: newTitle } : c))
                                    }
                                }}>
                                {chapters.find(c => c.id === activeChapterId)?.title}
                            </h2>
                        )}

                        {!isPreview ? (
                            <textarea
                                value={content}
                                onChange={handleContentChange}
                                placeholder="Escribí el contenido de tu obra acá... Podés usar Markdown."
                                className="flex-1 w-full min-h-[60vh] resize-none bg-transparent text-lg leading-relaxed text-folio-fg placeholder:text-folio-muted focus:outline-none pb-32"
                            />
                        ) : (
                            <div className="prose prose-stone prose-lg max-w-none text-folio-fg pb-32">
                                {content ? (
                                    <ReactMarkdown>{content}</ReactMarkdown>
                                ) : (
                                    <p className="italic text-folio-muted">Nada para mostrar todavía.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}
