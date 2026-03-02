"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import AddBookModal from "@/components/shelf/AddBookModal"
import BookCard from "@/components/shelf/BookCard"
import type { ShelfEntry } from "@/types/database.types"

// ── Status display order ──────────────────────────────────────
const STATUS_SECTIONS = [
    { key: "reading", label: "Leyendo", emoji: "📖" },
    { key: "read", label: "Leídos", emoji: "✅" },
    { key: "want_to_read", label: "Quiero leer", emoji: "📌" },
    { key: "abandoned", label: "Abandonados", emoji: "🚫" },
] as const

interface ShelfPageClientProps {
    entries: ShelfEntry[]
}

export default function ShelfPageClient({ entries }: ShelfPageClientProps) {
    const router = useRouter()
    const [modalOpen, setModalOpen] = useState(false)

    // Group entries by status
    const grouped = STATUS_SECTIONS.map((section) => ({
        ...section,
        books: entries.filter((e) => e.status === section.key),
    }))

    return (
        <>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Mi Estante</h1>
                    <p className="mt-1 text-sm text-folio-muted">
                        {entries.length} libro{entries.length !== 1 ? "s" : ""} en total
                    </p>
                </div>
                <Button
                    onClick={() => setModalOpen(true)}
                    className="bg-folio-accent text-white hover:bg-folio-accent/90"
                >
                    + Agregar libro
                </Button>
            </div>

            {/* Stats bar */}
            {entries.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-4">
                    {grouped.map((section) => (
                        <div
                            key={section.key}
                            className="flex items-center gap-1.5 text-sm text-folio-muted"
                        >
                            <span>{section.emoji}</span>
                            <span className="font-medium text-folio-fg">
                                {section.books.length}
                            </span>
                            <span>{section.label}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Sections by status */}
            {entries.length === 0 ? (
                <div className="mt-16 text-center">
                    <p className="text-lg text-folio-muted">
                        Tu estante está vacío
                    </p>
                    <p className="mt-1 text-sm text-folio-muted">
                        Buscá un libro y empezá a llenar tu biblioteca.
                    </p>
                </div>
            ) : (
                <div className="mt-8 flex flex-col gap-10">
                    {grouped
                        .filter((s) => s.books.length > 0)
                        .map((section) => (
                            <section key={section.key}>
                                <h2 className="mb-4 text-lg font-semibold">
                                    {section.emoji} {section.label}
                                    <span className="ml-2 text-sm font-normal text-folio-muted">
                                        ({section.books.length})
                                    </span>
                                </h2>
                                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                                    {section.books.map((entry) => (
                                        <BookCard key={entry.id} entry={entry} />
                                    ))}
                                </div>
                            </section>
                        ))}
                </div>
            )}

            {/* Modal */}
            <AddBookModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                onBookAdded={() => router.refresh()}
            />
        </>
    )
}
