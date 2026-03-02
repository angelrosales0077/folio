import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogoutButton } from "./LogoutButton"

export default async function Navbar() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    let profile: { username: string; display_name: string | null; avatar_url: string | null } | null = null

    if (user) {
        const { data } = await supabase
            .from("profiles")
            .select("username, display_name, avatar_url")
            .eq("id", user.id)
            .single()
        profile = data
    }

    return (
        <header className="sticky top-0 z-50 w-full border-b border-folio-border bg-folio-bg/95 backdrop-blur supports-[backdrop-filter]:bg-folio-bg/60">
            <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
                {/* Logo */}
                <Link href="/" className="font-serif text-xl font-bold tracking-tight text-folio-fg">
                    FOLIO
                </Link>

                {/* Navigation Links */}
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href="/explore">Explorar</Link>
                    </Button>

                    {user && profile ? (
                        <>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href="/dashboard/shelf">Mi Estante</Link>
                            </Button>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="gap-2 pl-2">
                                        <Avatar className="h-6 w-6">
                                            <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.username} />
                                            <AvatarFallback className="text-xs bg-folio-accent text-white">
                                                {(profile.display_name ?? profile.username).charAt(0).toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="hidden sm:inline">{profile.display_name ?? profile.username}</span>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem asChild>
                                        <Link href={`/${profile.username}`}>Mi Perfil</Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/dashboard">Dashboard</Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/dashboard/settings">Configuración</Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <LogoutButton />
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </>
                    ) : (
                        <>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href="/login">Iniciar sesión</Link>
                            </Button>
                            <Button size="sm" asChild>
                                <Link href="/register">Crear cuenta</Link>
                            </Button>
                        </>
                    )}
                </div>
            </nav>
        </header>
    )
}
