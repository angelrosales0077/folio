"use client"

import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { toggleFollow } from "@/lib/actions/user-actions"

interface FollowButtonProps {
    targetUserId: string
    currentUserId: string | null
    initialIsFollowing: boolean
}

export default function FollowButton({
    targetUserId,
    currentUserId,
    initialIsFollowing,
}: FollowButtonProps) {
    const [isFollowing, setIsFollowing] = useState(initialIsFollowing)
    const [isPending, startTransition] = useTransition()

    // Don't render for yourself or if not logged in
    if (!currentUserId || currentUserId === targetUserId) {
        return null
    }

    const handleToggle = () => {
        // Optimistic update
        const nextState = !isFollowing
        setIsFollowing(nextState)

        startTransition(async () => {
            const { error } = await toggleFollow(targetUserId, !nextState)
            if (error) {
                // Revert on error
                setIsFollowing(!nextState)
            }
        })
    }

    if (isFollowing) {
        return (
            <Button
                variant="outline"
                size="sm"
                onClick={handleToggle}
                disabled={isPending}
                className="w-full sm:w-auto"
            >
                Siguiendo
            </Button>
        )
    }

    return (
        <Button
            size="sm"
            onClick={handleToggle}
            disabled={isPending}
            className="w-full bg-folio-fg text-white hover:bg-folio-fg/90 sm:w-auto"
        >
            Seguir
        </Button>
    )
}
