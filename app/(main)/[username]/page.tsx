import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import BookCard from "@/components/shelf/BookCard"
import FollowButton from "@/components/profile/FollowButton"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import Link from "next/link"
import type { ShelfEntry } from "@/types/database.types"

interface ProfilePageProps {
    params: Promise<{ username: string }>
}

export default async function ProfilePage({ params }: ProfilePageProps) {
    const { username } = await params
    const supabase = await createClient()
    const {
        data: { user: currentUser },
    } = await supabase.auth.getUser()

    // Fetch profile
    const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .single()

    if (!profile) {
        notFound()
    }

    // Count books read
    const { count: booksRead } = await supabase
        .from("shelf_entries")
        .select("*", { count: "exact", head: true })
        .eq("user_id", profile.id)
        .eq("status", "read")

    // Count published works
    const { count: worksPublished } = await supabase
        .from("works")
        .select("*", { count: "exact", head: true })
        .eq("author_id", profile.id)
        .eq("status", "published")

    // Last 6 books read
    const { data: recentBooks } = await supabase
        .from("shelf_entries")
        .select("*")
        .eq("user_id", profile.id)
        .eq("status", "read")
        .order("date_finished", { ascending: false })
        .limit(6)

    // Last 4 public reviews
    const { data: recentReviews } = await supabase
        .from("reviews")
        .select("*")
        .eq("user_id", profile.id)
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(4)

    // Published works
    const { data: publishedWorks } = await supabase
        .from("works")
        .select("*")
        .eq("author_id", profile.id)
        .eq("status", "published")
        .order("published_at", { ascending: false })

    // Count followers
    const { count: followersCount } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("following_id", profile.id)

    // Count following
    const { count: followingCount } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", profile.id)

    // Check if current user is following this profile
    let isFollowing = false
    if (currentUser && currentUser.id !== profile.id) {
        const { data } = await supabase
            .from("follows")
            .select("follower_id")
            .match({ follower_id: currentUser.id, following_id: profile.id })
            .single()
        if (data) isFollowing = true
    }

    return (
        <div className="flex flex-col gap-8">
            {/* Profile Header */}
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <Avatar className="h-24 w-24 border-2 border-folio-border">
                    <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.username} />
                    <AvatarFallback className="bg-folio-accent text-2xl text-white">
                        {(profile.display_name ?? profile.username).charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>

                <div className="flex flex-col items-center gap-1 sm:items-start">
                    <h1 className="text-2xl font-bold">{profile.display_name ?? profile.username}</h1>
                    <p className="text-sm text-folio-muted">@{profile.username}</p>
                    {profile.bio && (
                        <p className="mt-2 max-w-md text-sm text-folio-fg/80">{profile.bio}</p>
                    )}

                    <div className="mt-3 flex gap-6">
                        <div className="text-center">
                            <p className="text-lg font-bold text-folio-fg">{booksRead ?? 0}</p>
                            <p className="text-xs text-folio-muted">Libros</p>
                        </div>
                        <Separator orientation="vertical" className="h-10" />
                        <div className="text-center">
                            <p className="text-lg font-bold text-folio-fg">{followersCount ?? 0}</p>
                            <p className="text-xs text-folio-muted">Seguidores</p>
                        </div>
                        <Separator orientation="vertical" className="h-10" />
                        <div className="text-center">
                            <p className="text-lg font-bold text-folio-fg">{followingCount ?? 0}</p>
                            <p className="text-xs text-folio-muted">Siguiendo</p>
                        </div>
                    </div>
                </div>

                <div className="mt-4 w-full sm:ml-auto sm:mt-0 sm:w-auto">
                    <FollowButton
                        targetUserId={profile.id}
                        currentUserId={currentUser?.id ?? null}
                        initialIsFollowing={isFollowing}
                    />
                </div>
            </div>

            {/* Published Works */}
            {publishedWorks && publishedWorks.length > 0 && (
                <section>
                    <h2 className="mb-4 text-lg font-semibold">Obras publicadas</h2>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {publishedWorks.map((work) => (
                            <Link key={work.id} href={`/work/${work.slug}`} className="group flex flex-col gap-2">
                                <div className="relative aspect-[2/3] w-full overflow-hidden rounded-md border border-folio-border shadow-sm transition-transform group-hover:-translate-y-1 group-hover:shadow-md">
                                    {work.cover_url ? (
                                        <img src={work.cover_url} alt={work.title} className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full flex-col items-center justify-center bg-[#1C1C1C] p-3 text-center text-white">
                                            <h3 className="font-serif text-sm font-bold line-clamp-3">{work.title}</h3>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <h3 className="font-serif font-medium text-folio-fg group-hover:text-folio-accent line-clamp-1">{work.title}</h3>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[10px] uppercase font-bold text-folio-muted">
                                            {work.type === 'novel' ? 'Novela' :
                                                work.type === 'short_story' ? 'Cuento' :
                                                    work.type === 'poetry' ? 'Poesía' :
                                                        work.type === 'essay' ? 'Ensayo' : 'Obra'}
                                        </span>
                                        <span className="h-1 w-1 rounded-full bg-folio-border"></span>
                                        <span className="text-xs font-medium text-folio-fg">
                                            {work.price_type === 'free' ? 'Gratis' :
                                                work.price_type === 'fixed' ? `$${work.price_amount.toFixed(2)}` :
                                                    'Aporte'}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Recent Books */}
            {recentBooks && recentBooks.length > 0 && (
                <section>
                    <h2 className="mb-4 text-lg font-semibold">Últimos libros leídos</h2>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
                        {recentBooks.map((book) => (
                            <BookCard
                                key={book.id}
                                entry={book as ShelfEntry}
                                compact
                            />
                        ))}
                    </div>
                </section>
            )}

            {recentBooks && recentBooks.length === 0 && (
                <section className="text-center">
                    <p className="text-sm text-folio-muted">
                        Este usuario aún no ha marcado libros como leídos.
                    </p>
                </section>
            )}

            {/* Recent Reviews */}
            {recentReviews && recentReviews.length > 0 && (
                <section>
                    <h2 className="mb-4 text-lg font-semibold">Últimas reseñas</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {recentReviews.map((review) => (
                            <Link
                                key={review.id}
                                href={`/review/${review.slug}`}
                                className="group flex flex-col justify-between rounded-md border border-folio-border bg-white p-4 transition-colors hover:border-folio-accent/50 hover:bg-folio-bg/30"
                            >
                                <div>
                                    <h3 className="font-serif text-lg font-bold text-folio-fg group-hover:text-folio-accent">
                                        {review.title}
                                    </h3>
                                    <p className="mt-2 text-sm text-folio-muted">
                                        {review.content.length > 120
                                            ? review.content.substring(0, 120) + "..."
                                            : review.content}
                                    </p>
                                </div>
                                <div className="mt-4 flex items-center justify-between text-xs text-folio-muted">
                                    <span>
                                        {formatDistanceToNow(new Date(review.created_at), { locale: es, addSuffix: true })}
                                    </span>
                                    <span>Leer reseña →</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </div>
    )
}
