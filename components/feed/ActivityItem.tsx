import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { Database } from "@/types/database.types"
import type { ActivityPayload } from "@/lib/activity"

type Profile = Database["public"]["Tables"]["profiles"]["Row"]
type ActivityType = Database["public"]["Tables"]["activity_feed"]["Row"]["type"]

export interface ActivityItemProps {
    activity: {
        id: string
        type: ActivityType
        payload: any
        created_at: string
        user_id: string
        profiles: Profile | null // Joined via Supabase foreign key
    }
}

export default function ActivityItem({ activity }: ActivityItemProps) {
    const profile = activity.profiles
    const payload = activity.payload as ActivityPayload
    const timeAgo = formatDistanceToNow(new Date(activity.created_at), { addSuffix: true, locale: es })

    if (!profile || !payload) return null

    const username = profile.display_name ?? profile.username
    const profileLink = (
        <Link href={`/${profile.username}`} className="font-semibold text-folio-fg hover:underline">
            {username}
        </Link>
    )

    // Render logic based on event type
    let actionText = ""
    let hasBookPreview = false

    switch (activity.type) {
        case "added_to_shelf":
            actionText = " agregó a su estante "
            hasBookPreview = true
            break
        case "started_book":
            actionText = " empezó a leer "
            hasBookPreview = true
            break
        case "finished_book":
            actionText = " terminó "
            hasBookPreview = true
            break
        case "published_review":
            actionText = " escribió una reseña de "
            hasBookPreview = true // For now we'll just show the book until reviews have separate pages
            break
        case "published_work":
            actionText = " publicó "
            hasBookPreview = true // Custom works have title/cover too
            break
        case "created_list":
            actionText = " creó la lista "
            break
        default:
            actionText = " realizó una acción "
            break
    }

    return (
        <div className="flex gap-4 border-b border-folio-border py-4 last:border-0 hover:bg-folio-border/10 transition-colors px-2 rounded-lg">
            {/* Avatar */}
            <Link href={`/${profile.username}`} className="shrink-0 mt-1">
                <Avatar className="h-10 w-10 border border-folio-border shadow-sm">
                    <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.username} />
                    <AvatarFallback className="bg-folio-accent text-white font-medium text-sm">
                        {(profile.display_name ?? profile.username).charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>
            </Link>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="text-sm text-folio-fg/90">
                    {profileLink}
                    <span className="text-folio-muted">{actionText}</span>
                    <span className="font-serif italic font-medium">{payload.title}</span>
                </div>

                <div className="mt-1 text-xs text-folio-muted">
                    {timeAgo}
                </div>

                {/* Optional book preview card */}
                {hasBookPreview && (
                    <div className="mt-3 flex gap-3 p-3 rounded-md border border-folio-border/60 bg-white">
                        {payload.cover_url ? (
                            <img
                                src={payload.cover_url}
                                alt={payload.title}
                                className="h-20 w-14 shrink-0 rounded object-cover shadow-sm"
                            />
                        ) : (
                            <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded bg-folio-border/50 text-[10px] text-folio-muted text-center shadow-sm">
                                Sin tapa
                            </div>
                        )}
                        <div className="flex flex-col justify-center min-w-0">
                            <p className="font-serif text-sm font-medium line-clamp-2">
                                {payload.title}
                            </p>
                            {payload.author && (
                                <p className="mt-1 text-xs text-folio-muted line-clamp-1">
                                    {payload.author}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
