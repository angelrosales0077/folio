import { notFound } from "next/navigation"
import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import { createClient } from "@/lib/supabase/server"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ShareButton } from "@/components/ui/ShareButton"
import type { Metadata } from 'next'

interface ReviewPageProps {
    params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ReviewPageProps): Promise<Metadata> {
    const { slug } = await params
    const supabase = await createClient()

    const { data: review } = await supabase
        .from("reviews")
        .select("*, profiles(username)")
        .eq("slug", slug)
        .single()

    if (!review) return {}

    return {
        title: `${review.profiles?.username} reseñó ${review.title} | FOLIO`,
        description: review.content.substring(0, 160) + (review.content.length > 160 ? "..." : ""),
        openGraph: {
            title: `${review.profiles?.username} reseñó ${review.title}`,
            description: review.content.substring(0, 160) + "...",
            type: "article",
        }
    }
}

export default async function ReviewPage({ params }: ReviewPageProps) {
    const { slug } = await params
    const supabase = await createClient()

    // Increment read count via RPC or directly fetching it and saving... wait we don't have RPC.
    // We can't do an increment here directly without triggering a re-render loop if not careful,
    // but Server Components only render on load. We will fetch first, then check is_public.
    const { data: review } = await supabase
        .from("reviews")
        .select(`
            *,
            profiles(id, username, display_name, avatar_url),
            shelf_entries(rating, cover_url, author)
        `)
        .eq("slug", slug)
        .single()

    if (!review) {
        notFound()
    }

    const { data: { user } } = await supabase.auth.getUser()

    if (!review.is_public && user?.id !== review.user_id) {
        notFound()
    }

    // Increment read_count if not the author
    if (user?.id !== review.user_id) {
        // Run asynchronously, no need to wait
        supabase.from("reviews").update({ read_count: review.read_count + 1 }).eq("id", review.id).then()
    }

    const reviewerProfile = review.profiles
    const shelfEntry = review.shelf_entries

    // Fallbacks just in case
    const bookAuthor = shelfEntry ? shelfEntry.author : null
    const bookCover = shelfEntry ? shelfEntry.cover_url : null
    const bookRating = shelfEntry ? shelfEntry.rating : null
    const displayName = reviewerProfile?.display_name || reviewerProfile?.username || "Usuario Gnomo"
    const username = reviewerProfile?.username

    return (
        <article className="mx-auto flex max-w-4xl flex-col gap-12 sm:flex-row">
            {/* Left Column: Book Details */}
            <aside className="flex w-full shrink-0 flex-col items-center gap-4 sm:w-64 sm:items-start">
                <div className="relative aspect-[2/3] w-48 overflow-hidden rounded-md border border-folio-border bg-folio-border/50 shadow-sm sm:w-full">
                    {bookCover ? (
                        <img
                            src={bookCover}
                            alt={`Portada de ${review.title}`}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center p-4 text-center">
                            <span className="text-sm text-folio-muted">Sin portada</span>
                        </div>
                    )}
                </div>

                <div className="w-full text-center sm:text-left">
                    <h2 className="font-serif text-xl font-bold leading-tight">{review.title}</h2>
                    {bookAuthor && (
                        <p className="mt-1 text-sm text-folio-muted">{bookAuthor}</p>
                    )}

                    {bookRating && (
                        <div className="mt-3 flex justify-center gap-1 sm:justify-start">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <span
                                    key={star}
                                    className={`text-lg ${star <= bookRating ? "text-amber-500" : "text-folio-border"
                                        }`}
                                >
                                    ★
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </aside>

            {/* Right Column: Review Content */}
            <main className="flex-1 min-w-0">
                {/* Author Info */}
                <div className="mb-8 flex items-center justify-between">
                    <Link href={`/${username}`} className="flex items-center gap-3 transition-opacity hover:opacity-80">
                        <Avatar className="h-10 w-10 border border-folio-border">
                            <AvatarImage src={reviewerProfile?.avatar_url || undefined} alt={username} />
                            <AvatarFallback className="bg-folio-accent text-white">
                                {displayName.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-medium leading-none">{displayName}</p>
                            <p className="mt-1 text-xs text-folio-muted">
                                {formatDistanceToNow(new Date(review.created_at), { locale: es, addSuffix: true })}
                            </p>
                        </div>
                    </Link>

                    <ShareButton />
                </div>

                {/* Review body */}
                <div className="prose prose-stone prose-lg max-w-none text-folio-fg prose-headings:font-serif">
                    <ReactMarkdown>{review.content}</ReactMarkdown>
                </div>
            </main>
        </article>
    )
}
