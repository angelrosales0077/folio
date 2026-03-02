import { redirect } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Eye, Plus, Pencil, Trash2 } from "lucide-react"

export default async function DashboardReviewsPage() {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    const { data: reviews } = await supabase
        .from("reviews")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

    return (
        <div className="flex flex-col gap-6 p-6">
            <div className="flex items-center justify-between border-b border-folio-border pb-4">
                <div>
                    <h1 className="font-serif text-2xl font-bold text-folio-fg">Mis Reseñas</h1>
                    <p className="text-sm text-folio-muted mt-1">Gestioná tus reseñas de libros guardados.</p>
                </div>
                <Button className="bg-folio-accent text-white" asChild>
                    <Link href="/dashboard/reviews/new">
                        <Plus className="mr-2 h-4 w-4" /> Nueva reseña
                    </Link>
                </Button>
            </div>

            {(!reviews || reviews.length === 0) ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-folio-border bg-folio-bg/50 py-16 text-center">
                    <p className="mb-4 text-sm font-medium text-folio-muted">
                        Todavía no publicaste ninguna reseña.
                    </p>
                    <Button variant="outline" asChild>
                        <Link href="/dashboard/reviews/new">Escribir mi primera reseña</Link>
                    </Button>
                </div>
            ) : (
                <div className="overflow-hidden rounded-md border border-folio-border bg-white shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-folio-border bg-folio-bg/50 text-xs text-folio-muted">
                            <tr>
                                <th className="px-4 py-3 font-medium">Libro</th>
                                <th className="px-4 py-3 font-medium">Estado</th>
                                <th className="px-4 py-3 font-medium">Vistas</th>
                                <th className="px-4 py-3 font-medium">Fecha</th>
                                <th className="px-4 py-3 text-right font-medium">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-folio-border">
                            {reviews.map((review) => (
                                <tr key={review.id} className="transition-colors hover:bg-folio-bg/50">
                                    <td className="px-4 py-3">
                                        <p className="font-serif font-medium text-folio-fg">
                                            {review.title}
                                        </p>
                                        <Link
                                            href={`/review/${review.slug}`}
                                            className="text-xs text-folio-muted hover:underline"
                                            target="_blank"
                                        >
                                            /{review.slug}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${review.is_public
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : "bg-amber-100 text-amber-800"
                                                }`}
                                        >
                                            {review.is_public ? "Publicada" : "Borrador"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5 text-folio-muted">
                                            <Eye className="h-3.5 w-3.5" />
                                            <span>{review.read_count}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-folio-muted whitespace-nowrap">
                                        {format(new Date(review.created_at), "d MMM, yyyy", { locale: es })}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-folio-muted hover:text-folio-fg" asChild>
                                                <Link href={`/dashboard/reviews/${review.id}/edit`}>
                                                    <Pencil className="h-4 w-4" />
                                                    <span className="sr-only">Editar</span>
                                                </Link>
                                            </Button>
                                            {/* Note: In a real app we'd have a delete action here, but for this step we'll just show the button */}
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-folio-muted hover:text-destructive">
                                                <Trash2 className="h-4 w-4" />
                                                <span className="sr-only">Eliminar</span>
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
