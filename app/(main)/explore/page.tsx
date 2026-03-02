import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import FollowButton from "@/components/profile/FollowButton"

export const metadata = {
    title: "Descubrir lectores — FOLIO",
}

export default async function ExplorePage() {
    const supabase = await createClient()
    const {
        data: { user: currentUser },
    } = await supabase.auth.getUser()

    // Fetch the 20 most recent profiles
    const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20)

    // If logged in, fetch the profiles this user is already following
    let followingSet = new Set<string>()
    if (currentUser) {
        const { data: follows } = await supabase
            .from("follows")
            .select("following_id")
            .eq("follower_id", currentUser.id)

        if (follows) {
            follows.forEach(f => followingSet.add(f.following_id))
        }
    }

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">Descubrí lectores</h1>

            <div className="flex flex-col gap-4">
                {profiles?.map((profile) => (
                    <div
                        key={profile.id}
                        className="flex items-center gap-4 p-4 rounded-xl border border-folio-border bg-white shadow-sm"
                    >
                        <Link href={`/${profile.username}`} className="shrink-0">
                            <Avatar className="h-14 w-14 border border-folio-border">
                                <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.username} />
                                <AvatarFallback className="bg-folio-accent text-white font-medium text-lg">
                                    {(profile.display_name ?? profile.username).charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                        </Link>

                        <div className="flex-1 min-w-0">
                            <Link href={`/${profile.username}`} className="hover:underline">
                                <h2 className="font-semibold text-folio-fg truncate">
                                    {profile.display_name ?? profile.username}
                                </h2>
                                <p className="text-sm text-folio-muted truncate">
                                    @{profile.username}
                                </p>
                            </Link>

                            {profile.bio && (
                                <p className="mt-1 text-sm text-folio-fg/80 line-clamp-2">
                                    {profile.bio}
                                </p>
                            )}
                        </div>

                        <div className="shrink-0 pl-2">
                            <FollowButton
                                targetUserId={profile.id}
                                currentUserId={currentUser?.id ?? null}
                                initialIsFollowing={followingSet.has(profile.id)}
                            />
                        </div>
                    </div>
                ))}

                {(!profiles || profiles.length === 0) && (
                    <div className="text-center py-12 text-folio-muted">
                        Aún no hay usuarios registrados.
                    </div>
                )}
            </div>
        </div>
    )
}
