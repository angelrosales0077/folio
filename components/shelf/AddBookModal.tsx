"use client"

import { useState, useEffect, useCallback } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { addBookToShelf } from "@/lib/actions/shelf"
import type { OpenLibraryBook } from "@/lib/open-library"

// ── Status config ─────────────────────────────────────────────
const STATUS_OPTIONS = [
    { value: "read", label: "Leído", color: "#3B7A3B" },
    { value: "reading", label: "Leyendo", color: "#2B6CB0" },
    { value: "want_to_read", label: "Quiero leer", color: "#8C8275" },
    { value: "abandoned", label: "Abandonado", color: "#A0522D" },
] as const

type ShelfStatus = (typeof STATUS_OPTIONS)[number]["value"]

// ── Props ─────────────────────────────────────────────────────
interface AddBookModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onBookAdded: () => void
}

export default function AddBookModal({
    open,
    onOpenChange,
    onBookAdded,
}: AddBookModalProps) {
    // Search state
    const [query, setQuery] = useState("")
    const [results, setResults] = useState<OpenLibraryBook[]>([])
    const [searching, setSearching] = useState(false)

    // Selection state
    const [selectedBook, setSelectedBook] = useState<OpenLibraryBook | null>(null)
    const [status, setStatus] = useState<ShelfStatus>("want_to_read")
    const [rating, setRating] = useState<number>(0)
    const [notes, setNotes] = useState("")
    const [saving, setSaving] = useState(false)

    // ── Debounced search ──────────────────────────────────────
    useEffect(() => {
        if (query.trim().length < 2) {
            setResults([])
            return
        }

        const timer = setTimeout(async () => {
            setSearching(true)
            try {
                const res = await fetch(
                    `/api/books/search?q=${encodeURIComponent(query.trim())}`
                )
                if (res.ok) {
                    const data: OpenLibraryBook[] = await res.json()
                    setResults(data)
                }
            } catch {
                // silently fail — results stay empty
            } finally {
                setSearching(false)
            }
        }, 400)

        return () => clearTimeout(timer)
    }, [query])

    // ── Reset on close ────────────────────────────────────────
    const handleOpenChange = useCallback(
        (nextOpen: boolean) => {
            if (!nextOpen) {
                setQuery("")
                setResults([])
                setSelectedBook(null)
                setStatus("want_to_read")
                setRating(0)
                setNotes("")
            }
            onOpenChange(nextOpen)
        },
        [onOpenChange]
    )

    // ── Confirm & save ────────────────────────────────────────
    const handleConfirm = async () => {
        if (!selectedBook) return

        setSaving(true)
        try {
            const { error } = await addBookToShelf({
                ol_work_id: selectedBook.ol_work_id,
                title: selectedBook.title,
                author: selectedBook.author,
                cover_url: selectedBook.cover_url,
                status,
                rating: rating > 0 ? rating : null,
                private_notes: notes.trim() || null,
            })

            if (!error) {
                handleOpenChange(false)
                onBookAdded()
            }
        } finally {
            setSaving(false)
        }
    }

    // ── Render ─────────────────────────────────────────────────
    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {selectedBook ? "Configurar libro" : "Agregar libro"}
                    </DialogTitle>
                </DialogHeader>

                {!selectedBook ? (
                    /* ── STEP 1: Search ─────────────────────────── */
                    <div className="flex flex-col gap-4">
                        <Input
                            placeholder="Buscar por título o autor…"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            autoFocus
                        />

                        {searching && (
                            <p className="text-center text-sm text-folio-muted">
                                Buscando…
                            </p>
                        )}

                        {results.length > 0 && (
                            <ul className="flex flex-col gap-2">
                                {results.map((book) => (
                                    <li key={book.ol_work_id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedBook(book)}
                                            className="flex w-full items-start gap-3 rounded-md border border-folio-border p-3 text-left transition-colors hover:bg-folio-border/30"
                                        >
                                            {book.cover_url ? (
                                                <img
                                                    src={book.cover_url}
                                                    alt={book.title}
                                                    className="h-[72px] w-[48px] shrink-0 rounded object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-[72px] w-[48px] shrink-0 items-center justify-center rounded bg-folio-border/50">
                                                    <span className="text-[10px] text-folio-muted">
                                                        Sin tapa
                                                    </span>
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <p className="font-serif text-sm font-medium leading-tight">
                                                    {book.title}
                                                </p>
                                                {book.author && (
                                                    <p className="mt-1 text-xs text-folio-muted">
                                                        {book.author}
                                                    </p>
                                                )}
                                            </div>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {!searching && query.trim().length >= 2 && results.length === 0 && (
                            <p className="text-center text-sm text-folio-muted">
                                No se encontraron resultados.
                            </p>
                        )}
                    </div>
                ) : (
                    /* ── STEP 2: Configure ──────────────────────── */
                    <div className="flex flex-col gap-5">
                        {/* Book preview */}
                        <div className="flex items-start gap-3">
                            {selectedBook.cover_url ? (
                                <img
                                    src={selectedBook.cover_url}
                                    alt={selectedBook.title}
                                    className="h-[72px] w-[48px] shrink-0 rounded object-cover"
                                />
                            ) : (
                                <div className="flex h-[72px] w-[48px] shrink-0 items-center justify-center rounded bg-folio-border/50">
                                    <span className="text-[10px] text-folio-muted">
                                        Sin tapa
                                    </span>
                                </div>
                            )}
                            <div className="min-w-0">
                                <p className="font-serif text-sm font-medium">
                                    {selectedBook.title}
                                </p>
                                {selectedBook.author && (
                                    <p className="mt-0.5 text-xs text-folio-muted">
                                        {selectedBook.author}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Status selector */}
                        <div>
                            <p className="mb-2 text-sm font-medium">Estado</p>
                            <div className="flex flex-wrap gap-2">
                                {STATUS_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setStatus(opt.value)}
                                        className="rounded-full px-3 py-1.5 text-xs font-medium transition-all"
                                        style={{
                                            backgroundColor:
                                                status === opt.value
                                                    ? opt.color
                                                    : "transparent",
                                            color:
                                                status === opt.value
                                                    ? "#FFFFFF"
                                                    : opt.color,
                                            border: `1.5px solid ${opt.color}`,
                                        }}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Rating */}
                        <div>
                            <p className="mb-2 text-sm font-medium">
                                Rating{" "}
                                <span className="font-normal text-folio-muted">
                                    (opcional)
                                </span>
                            </p>
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() =>
                                            setRating(rating === star ? 0 : star)
                                        }
                                        className="text-2xl transition-transform hover:scale-110"
                                        aria-label={`${star} estrella${star > 1 ? "s" : ""}`}
                                    >
                                        {star <= rating ? (
                                            <span className="text-amber-500">★</span>
                                        ) : (
                                            <span className="text-folio-border">★</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Private notes */}
                        <div>
                            <p className="mb-2 text-sm font-medium">
                                Notas privadas{" "}
                                <span className="font-normal text-folio-muted">
                                    (opcional)
                                </span>
                            </p>
                            <Textarea
                                placeholder="Tus pensamientos sobre este libro…"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={3}
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-between gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedBook(null)}
                            >
                                ← Volver
                            </Button>
                            <Button
                                onClick={handleConfirm}
                                disabled={saving}
                                className="bg-folio-accent text-white hover:bg-folio-accent/90"
                            >
                                {saving ? "Guardando…" : "Agregar al estante"}
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
