import type { ShelfEntry } from "@/types/database.types"

// ── Status display config ────────────────────────────────────
const STATUS_CONFIG: Record<
    NonNullable<ShelfEntry["status"]>,
    { label: string; color: string; bg: string }
> = {
    read: { label: "Leído", color: "#3B7A3B", bg: "#3B7A3B18" },
    reading: { label: "Leyendo", color: "#2B6CB0", bg: "#2B6CB018" },
    want_to_read: { label: "Quiero leer", color: "#8C8275", bg: "#8C827518" },
    abandoned: { label: "Abandonado", color: "#A0522D", bg: "#A0522D18" },
}

interface BookCardProps {
    entry: ShelfEntry
    /** Compact mode: cover + title only (for public profile preview) */
    compact?: boolean
}

export default function BookCard({ entry, compact = false }: BookCardProps) {
    const statusInfo = entry.status ? STATUS_CONFIG[entry.status] : null

    return (
        <div className="overflow-hidden rounded-lg border border-folio-border bg-white">
            {/* Cover */}
            {entry.cover_url ? (
                <img
                    src={entry.cover_url}
                    alt={entry.title}
                    className="aspect-[2/3] w-full object-cover"
                />
            ) : (
                <div className="flex aspect-[2/3] w-full items-center justify-center bg-folio-border/30">
                    <span className="text-xs text-folio-muted">Sin portada</span>
                </div>
            )}

            {/* Info */}
            <div className="p-3">
                <p className="line-clamp-2 font-serif text-sm font-medium leading-tight">
                    {entry.title}
                </p>

                {!compact && entry.author && (
                    <p className="mt-1 line-clamp-1 text-xs text-folio-muted">
                        {entry.author}
                    </p>
                )}

                {!compact && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        {/* Status badge */}
                        {statusInfo && (
                            <span
                                className="inline-block rounded-full px-2 py-0.5 text-[11px] font-medium"
                                style={{
                                    color: statusInfo.color,
                                    backgroundColor: statusInfo.bg,
                                }}
                            >
                                {statusInfo.label}
                            </span>
                        )}

                        {/* Star rating */}
                        {entry.rating && entry.rating > 0 && (
                            <span className="flex text-xs">
                                {[1, 2, 3, 4, 5].map((s) => (
                                    <span
                                        key={s}
                                        className={
                                            s <= entry.rating!
                                                ? "text-amber-500"
                                                : "text-folio-border"
                                        }
                                    >
                                        ★
                                    </span>
                                ))}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}
