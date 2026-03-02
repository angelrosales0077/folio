import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, Eye, BookOpen, Star, TrendingUp } from "lucide-react"

export default async function StatsPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    // -- 1. Financial Stats & Recent Sales --
    // Fetch all works authored by the user
    const { data: userWorks } = await supabase
        .from("works")
        .select("id, title")
        .eq("author_id", user.id)

    let totalEarned = 0
    let monthlySales = 0
    let topSellingWork = { title: "Ninguna", revenue: 0 }
    let recentSales: any[] = []

    if (userWorks && userWorks.length > 0) {
        const workIds = userWorks.map(w => w.id)

        // Fetch purchases for these works
        const { data: purchases } = await supabase
            .from("purchases")
            .select("*, works(title)")
            .in("work_id", workIds)
            .order("created_at", { ascending: false })

        // Fetch profile to know pro status for fees
        const { data: profile } = await supabase
            .from("profiles")
            .select("is_pro")
            .eq("id", user.id)
            .single()

        const commissionPercent = profile?.is_pro ? 8 : 12

        if (purchases) {
            const currentMonth = new Date().getMonth()
            const currentYear = new Date().getFullYear()

            // Calculate revenue per work to find the top selling one
            const workRevenue: Record<string, number> = {}

            purchases.forEach(p => {
                if (p.amount_paid) {
                    const netEarned = p.amount_paid * (1 - commissionPercent / 100)
                    totalEarned += netEarned

                    const pDate = new Date(p.created_at)
                    if (pDate.getMonth() === currentMonth && pDate.getFullYear() === currentYear) {
                        monthlySales++
                    }

                    // Track revenue by work title
                    const title = (p.works as any)?.title || 'Desconocido'
                    if (!workRevenue[title]) workRevenue[title] = 0
                    workRevenue[title] += netEarned
                }
            })

            recentSales = purchases.slice(0, 20).map(p => ({
                ...p,
                net_earned: p.amount_paid ? p.amount_paid * (1 - commissionPercent / 100) : 0
            }))

            // Determine top selling work
            let maxRev = 0
            for (const [title, rev] of Object.entries(workRevenue)) {
                if (rev > maxRev) {
                    maxRev = rev
                    topSellingWork = { title, revenue: rev }
                }
            }
        }
    }

    // -- 2. Reading Statistics --
    // Total reviews written
    const { count: totalReviews } = await supabase
        .from("reviews")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)

    // Most read review
    const { data: topReview } = await supabase
        .from("reviews")
        .select("title, read_count")
        .eq("user_id", user.id)
        .order("read_count", { ascending: false })
        .limit(1)
        .single()

    // Books read this year
    const currentYear = new Date().getFullYear()
    const { data: readBooks } = await supabase
        .from("shelf_entries")
        .select("date_finished")
        .eq("user_id", user.id)
        .eq("status", "read")

    const booksReadThisYear = readBooks?.filter(b =>
        b.date_finished && new Date(b.date_finished).getFullYear() === currentYear
    ).length || 0

    return (
        <div className="flex flex-col gap-8 p-6">
            <div>
                <h1 className="font-serif text-2xl font-bold text-folio-fg">Métricas y Ventas</h1>
                <p className="text-sm text-folio-muted mt-1">
                    Visualiza el rendimiento financiero de tus obras y tus estadísticas de lectura.
                </p>
            </div>

            {/* Financial Overview Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card className="border-folio-border">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-folio-fg">Ganancia Neta Total</CardTitle>
                        <DollarSign className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-folio-fg">${totalEarned.toFixed(2)}</div>
                        <p className="text-xs text-folio-muted mt-1">Luego de comisiones de FOLIO</p>
                    </CardContent>
                </Card>

                <Card className="border-folio-border">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-folio-fg">Ventas este mes</CardTitle>
                        <TrendingUp className="h-4 w-4 text-folio-muted" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-folio-fg">{monthlySales}</div>
                        <p className="text-xs text-folio-muted mt-1">Total de obras adquiridas</p>
                    </CardContent>
                </Card>

                <Card className="border-folio-border">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-folio-fg">Obra Más Vendida</CardTitle>
                        <BookOpen className="h-4 w-4 text-folio-muted" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-md sm:text-lg font-bold text-folio-fg truncate" title={topSellingWork.title}>
                            {topSellingWork.title}
                        </div>
                        <p className="text-xs text-folio-muted mt-1">
                            {topSellingWork.revenue > 0 ? `$${topSellingWork.revenue.toFixed(2)} netos generados` : "Aún no hay ventas"}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Reading Statistics */}
            <h2 className="font-serif text-xl font-bold text-folio-fg mt-4 border-b border-folio-border pb-2">
                Tu impacto como lector
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="border-folio-border bg-folio-bg/30">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-folio-fg">Libros Leídos ({currentYear})</CardTitle>
                        <BookOpen className="h-4 w-4 text-folio-muted" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-folio-fg">{booksReadThisYear}</div>
                        <p className="text-xs text-folio-muted mt-1">Acabados en el año actual</p>
                    </CardContent>
                </Card>

                <Card className="border-folio-border bg-folio-bg/30">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-folio-fg">Reseñas Públicas</CardTitle>
                        <Star className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-folio-fg">{totalReviews || 0}</div>
                        <p className="text-xs text-folio-muted mt-1">Escritas por vos</p>
                    </CardContent>
                </Card>

                <Card className="border-folio-border bg-folio-bg/30">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-folio-fg">Reseña más vista</CardTitle>
                        <Eye className="h-4 w-4 text-folio-muted" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-md font-bold text-folio-fg truncate" title={topReview?.title}>
                            {topReview?.title || "Ninguna todavía"}
                        </div>
                        <p className="text-xs text-folio-muted mt-1">
                            {topReview?.read_count ? `${topReview.read_count} visualizaciones` : "0 visualizaciones"}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Sales Table */}
            <h2 className="font-serif text-xl font-bold text-folio-fg mt-4">Ventas Recientes</h2>
            {recentSales.length === 0 ? (
                <div className="rounded-lg border border-dashed border-folio-border p-12 text-center bg-folio-bg/50">
                    <DollarSign className="mx-auto h-8 w-8 text-folio-muted/50 mb-3" />
                    <h3 className="font-serif font-medium text-folio-fg">No hay ventas registradas</h3>
                    <p className="text-sm text-folio-muted mt-1 max-w-sm mx-auto">
                        Cuando los lectores compren tus obras, el historial aparecerá aquí. Asegurate de habilitar pagos en "Configuración".
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-md border border-folio-border bg-white shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-folio-border bg-folio-bg/50 text-xs text-folio-muted">
                            <tr>
                                <th className="px-4 py-3 font-medium">Obra</th>
                                <th className="px-4 py-3 font-medium">Fecha</th>
                                <th className="px-4 py-3 font-medium text-right hidden sm:table-cell">Monto Pagado</th>
                                <th className="px-4 py-3 font-medium text-right">Ganancia Neta</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-folio-border">
                            {recentSales.map((sale) => {
                                const bruto = sale.amount_paid || 0
                                const neto = sale.net_earned || 0
                                return (
                                    <tr key={sale.id} className="transition-colors hover:bg-folio-bg/50">
                                        <td className="px-4 py-3 font-medium text-folio-fg max-w-[200px] truncate">
                                            {(sale.works as any)?.title || 'Desconocido'}
                                        </td>
                                        <td className="px-4 py-3 text-folio-muted">
                                            {format(new Date(sale.created_at), "dd MMM yyyy", { locale: es })}
                                        </td>
                                        <td className="px-4 py-3 text-right text-folio-muted hidden sm:table-cell">
                                            ${bruto.toFixed(2)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-emerald-700">
                                            ${neto.toFixed(2)}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
