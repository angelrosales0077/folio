import { redirect } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Eye, Plus, Pencil, BookOpen } from "lucide-react"

export default async function DashboardWorksPage() {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    const { data: works } = await supabase
        .from("works")
        .select("*")
        .eq("author_id", user.id)
        .order("created_at", { ascending: false })

    const typeLabels: Record<string, string> = {
        novel: "Novela",
        short_story: "Cuento",
        poetry: "Poesía",
        essay: "Ensayo",
        other: "Otro"
    }

    return (
        <div className="flex flex-col gap-6 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-folio-border pb-4">
                <div>
                    <h1 className="font-serif text-2xl font-bold text-folio-fg">Mis Obras</h1>
                    <p className="text-sm text-folio-muted mt-1">Escribí, publicá y monetizá con FOLIO Press.</p>
                </div>
                <Button className="bg-folio-accent text-white" asChild>
                    <Link href="/dashboard/works/new">
                        <Plus className="mr-2 h-4 w-4" /> Nueva obra
                    </Link>
                </Button>
            </div>

            {(!works || works.length === 0) ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-folio-border bg-folio-bg/50 py-16 text-center">
                    <BookOpen className="mb-4 h-12 w-12 text-folio-muted/50" />
                    <h3 className="text-lg font-serif font-medium text-folio-fg">Todavía no tenés obras</h3>
                    <p className="mb-6 text-sm text-folio-muted max-w-sm mt-2">
                        Comenzá a escribir tu primer libro, cuento o ensayo y compartilo con la comunidad.
                    </p>
                    <Button variant="outline" asChild>
                        <Link href="/dashboard/works/new">Crear mi primera obra</Link>
                    </Button>
                </div>
            ) : (
                <div className="overflow-hidden rounded-md border border-folio-border bg-white shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-folio-border bg-folio-bg/50 text-xs text-folio-muted">
                            <tr>
                                <th className="px-4 py-3 font-medium">Obra</th>
                                <th className="px-4 py-3 font-medium hidden sm:table-cell">Estructura</th>
                                <th className="px-4 py-3 font-medium">Estado</th>
                                <th className="px-4 py-3 font-medium hidden md:table-cell">Precio</th>
                                <th className="px-4 py-3 font-medium">Lecturas</th>
                                <th className="px-4 py-3 text-right font-medium">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-folio-border">
                            {works.map((work) => (
                                <tr key={work.id} className="transition-colors hover:bg-folio-bg/50">
                                    <td className="px-4 py-3">
                                        <p className="font-serif font-medium text-folio-fg truncate max-w-[200px] sm:max-w-[300px]">
                                            {work.title}
                                        </p>
                                        <Link
                                            href={`/work/${work.slug}`}
                                            className="text-xs text-folio-muted hover:underline"
                                            target="_blank"
                                        >
                                            /{work.slug}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-3 hidden sm:table-cell">
                                        <span className="rounded-full border border-folio-border px-2.5 py-0.5 text-xs text-folio-muted font-medium bg-folio-bg">
                                            {work.type ? typeLabels[work.type] : "Desconocido"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${work.status === 'published'
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : "bg-amber-100 text-amber-800"
                                                }`}
                                        >
                                            {work.status === 'published' ? "Publicada" : "Borrador"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 hidden md:table-cell">
                                        {work.price_type === 'free' && <span className="text-emerald-600 font-medium">Gratis</span>}
                                        {work.price_type === 'fixed' && <span>${work.price_amount.toFixed(2)}</span>}
                                        {work.price_type === 'pay_what_you_want' && (
                                            <div>
                                                Pago Libre
                                                <div className="text-[10px] text-folio-muted mt-0.5">mín. ${work.price_minimum.toFixed(2)}</div>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5 text-folio-muted font-medium" title="Usuarios únicos que entraron a leer">
                                            <Eye className="h-3.5 w-3.5" />
                                            {/* Note: In a real environment with the view_count field from migrations, we'd use work.view_count. 
                                                If it's undefined (missing migration), we fallback to 0 safely. */}
                                            <span>{(work as any).view_count || 0}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <Button variant="ghost" size="sm" className="gap-2 text-folio-muted hover:text-folio-fg" asChild>
                                            <Link href={`/dashboard/works/${work.id}/edit`}>
                                                <Pencil className="h-4 w-4" />
                                                <span className="hidden lg:inline">Editar</span>
                                            </Link>
                                        </Button>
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
