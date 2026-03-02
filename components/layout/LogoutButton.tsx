"use client"

import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"

export function LogoutButton() {
    const router = useRouter()

    async function handleLogout() {
        const supabase = createClient()
        await supabase.auth.signOut()
        router.push("/")
        router.refresh()
    }

    return (
        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
            Cerrar sesión
        </DropdownMenuItem>
    )
}
