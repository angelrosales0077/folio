import { notFound } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import PurchaseButton from "@/components/works/PurchaseButton"
import type { Metadata } from 'next'

interface WorkPageProps {
    params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: WorkPageProps): Promise<Metadata> {
    const { slug } = await params
    const supabase = await createClient()

    const { data: work } = await supabase
        .from("works")
        .select("title, description, profiles(username)")
        .eq("slug", slug)
        .single()

    if (!work) return {}

    const username = (work.profiles as any)?.username || "usuario"
    const desc = work.description || `Leo ${work.title} de ${username} en FOLIO`

    return {
        title: `${work.title} por ${username} | FOLIO Press`,
        description: desc.substring(0, 160) + (desc.length > 160 ? "..." : ""),
        openGraph: {
            title: work.title,
            description: desc.substring(0, 160) + "...",
            type: "book",
        }
    }
}

export default async function WorkPage({ params }: WorkPageProps) {
    const { slug } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    // Fetch work and author profile
    const { data: work } = await supabase
        .from("works")
        .select(`
            *,
            profiles(id, username, display_name, mp_connected)
        `)
        .eq("slug", slug)
        .single()

    if (!work) {
        notFound()
    }

    if (work.status === "draft" && user?.id !== work.author_id) {
        notFound()
    }

    // Check access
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

    const typeLabels: Record<string, string> = {
        novel: "Novela",
        short_story: "Cuento Corto",
        poetry: "Poesía",
        essay: "Ensayo",
        other: "Miseláneo"
    }

    const profiles = work.profiles as any
    const authorDisplay = profiles?.display_name || profiles?.username
    const authorUsername = profiles?.username

    return (
        <article className="mx-auto flex max-w-5xl flex-col gap-10 md:flex-row md:items-start py-8">
            {/* Left: Cover */}
            <div className="flex w-full shrink-0 justify-center md:w-1/3 md:justify-end">
                <div className="relative aspect-[2/3] w-[240px] md:w-full max-w-[320px] overflow-hidden rounded-md border border-folio-border shadow-md">
                    {work.cover_url ? (
                        <img
                            src={work.cover_url}
                            alt={`Portada de ${work.title}`}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-[#1C1C1C] text-white">
                            <h2 className="font-serif text-3xl md:text-4xl font-bold leading-tight line-clamp-4">
                                {work.title}
                            </h2>
                            <p className="mt-4 text-sm text-white/70 font-serif">
                                por {authorDisplay}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Right: Metadata and Actions */}
            <div className="flex w-full flex-col md:w-2/3 md:pl-8">
                <div className="mb-6 border-b border-folio-border pb-6">
                    <h1 className="font-serif text-3xl md:text-5xl font-bold text-folio-fg">
                        {work.title}
                    </h1>
                    <p className="mt-2 text-lg text-folio-muted">
                        de <Link href={`/${authorUsername}`} className="text-folio-fg hover:underline font-medium">{authorDisplay}</Link>
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                        <span className="rounded-full bg-folio-border/50 px-3 py-1 text-folio-fg font-medium">
                            {work.genre || "Otro"}
                        </span>
                        <span className="rounded-full border border-folio-border px-3 py-1 text-folio-muted">
                            {work.type ? typeLabels[work.type] : "Publicación"}
                        </span>
                        {work.published_at && (
                            <span className="text-folio-muted px-2">
                                {format(new Date(work.published_at), "MMMM yyyy", { locale: es })}
                            </span>
                        )}
                        {work.status === "draft" && (
                            <span className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 font-medium">
                                Borrador Privado
                            </span>
                        )}
                    </div>
                </div>

                {work.description && (
                    <div className="prose prose-stone text-folio-fg/90 mb-8 max-w-none">
                        <p className="whitespace-pre-wrap leading-relaxed">{work.description}</p>
                    </div>
                )}

                {/* Pricing and Action Area */}
                <div className="rounded-xl border border-folio-border bg-white p-6 shadow-sm max-w-md">
                    {/* Badge de precio */}
                    <div className="mb-4">
                        {work.price_type === 'free' && (
                            <span className="text-xl font-bold text-emerald-700">Gratis</span>
                        )}
                        {work.price_type === 'fixed' && (
                            <span className="text-xl font-bold text-folio-fg">${work.price_amount.toFixed(2)} ARS</span>
                        )}
                        {work.price_type === 'pay_what_you_want' && (
                            <div>
                                <span className="text-xl font-bold text-folio-fg">Pago libre</span>
                                <span className="text-sm text-folio-muted ml-2">
                                    {work.price_minimum > 0 ? `(desde $${work.price_minimum.toFixed(2)})` : "(podés pagar $0)"}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Acciones */}
                    <PurchaseButton
                        work={work}
                        currentUser={user}
                        hasAccess={hasAccess}
                    />
                </div>
            </div>
        </article>
    )
}
