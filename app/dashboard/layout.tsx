import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/login")
    }

    const dashboardLinks = [
        { href: "/dashboard", label: "Panel" },
        { href: "/dashboard/shelf", label: "Mi Estante" },
        { href: "/dashboard/reviews", label: "Reseñas" },
        { href: "/dashboard/works", label: "Mis Obras" },
        { href: "/dashboard/stats", label: "Estadísticas" },
        { href: "/dashboard/settings", label: "Configuración" },
    ]

    return (
        <div className="flex min-h-screen flex-col">
            {/* Dashboard header */}
            <header className="sticky top-0 z-50 border-b border-folio-border bg-folio-bg/95 backdrop-blur">
                <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
                    <Link href="/" className="font-serif text-xl font-bold text-folio-fg">
                        FOLIO
                    </Link>
                    <Link href="/feed" className="text-sm text-folio-muted hover:text-folio-fg">
                        ← Volver al feed
                    </Link>
                </div>
            </header>

            {/* Dashboard nav */}
            <nav className="border-b border-folio-border bg-folio-bg">
                <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4">
                    {dashboardLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="whitespace-nowrap px-3 py-3 text-sm text-folio-muted transition-colors hover:text-folio-fg border-b-2 border-transparent hover:border-folio-accent"
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            </nav>

            {/* Dashboard content */}
            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
                {children}
            </main>
        </div>
    )
}
