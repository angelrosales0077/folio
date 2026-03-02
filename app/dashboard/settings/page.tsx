"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod/v4"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import MPConnectButton from "@/components/profile/MPConnectButton"

const settingsSchema = z.object({
    display_name: z.string().min(1, "El nombre no puede estar vacío").max(50, "Máximo 50 caracteres"),
    bio: z.string().max(300, "Máximo 300 caracteres").optional().or(z.literal("")),
})

type SettingsFormData = z.infer<typeof settingsSchema>

export default function SettingsPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [isSaved, setIsSaved] = useState(false)
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
    const [isUploading, setIsUploading] = useState(false)
    const [username, setUsername] = useState("")
    const [userId, setUserId] = useState("")
    const [mpConnected, setMpConnected] = useState<boolean>(false)

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm<SettingsFormData>({
        resolver: zodResolver(settingsSchema),
    })

    // Load current profile
    useEffect(() => {
        async function loadProfile() {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            setUserId(user.id)

            const { data: profile } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .single()

            if (profile) {
                setUsername(profile.username)
                setAvatarUrl(profile.avatar_url)
                setMpConnected((profile as any).mp_connected || false)
                reset({
                    display_name: profile.display_name ?? "",
                    bio: profile.bio ?? "",
                })
            }
        }
        loadProfile()
    }, [reset])

    async function onSubmit(data: SettingsFormData) {
        setIsLoading(true)
        setIsSaved(false)

        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { error } = await supabase
            .from("profiles")
            .update({
                display_name: data.display_name,
                bio: data.bio || null,
            })
            .eq("id", user.id)

        if (!error) {
            setIsSaved(true)
            setTimeout(() => setIsSaved(false), 3000)
        }

        setIsLoading(false)
        router.refresh()
    }

    async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return

        setIsUploading(true)

        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const fileExt = file.name.split(".").pop()
        const filePath = `${user.id}/avatar.${fileExt}`

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from("avatars")
            .upload(filePath, file, { upsert: true })

        if (uploadError) {
            console.error("Upload error:", uploadError)
            setIsUploading(false)
            return
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from("avatars")
            .getPublicUrl(filePath)

        // Update profile
        await supabase
            .from("profiles")
            .update({ avatar_url: publicUrl })
            .eq("id", user.id)

        setAvatarUrl(publicUrl)
        setIsUploading(false)
        router.refresh()
    }

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-bold">Configuración</h1>

            {/* Avatar */}
            <Card className="border-folio-border">
                <CardHeader>
                    <CardTitle className="text-lg">Avatar</CardTitle>
                    <CardDescription>Subí una imagen para tu perfil</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                    <Avatar className="h-20 w-20 border-2 border-folio-border">
                        <AvatarImage src={avatarUrl ?? undefined} alt={username} />
                        <AvatarFallback className="bg-folio-accent text-xl text-white">
                            {username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <Label
                            htmlFor="avatar-upload"
                            className="cursor-pointer inline-flex items-center rounded-md border border-folio-border bg-white px-4 py-2 text-sm font-medium text-folio-fg hover:bg-folio-border/30 transition-colors"
                        >
                            {isUploading ? "Subiendo..." : "Cambiar avatar"}
                        </Label>
                        <Input
                            id="avatar-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleAvatarUpload}
                            disabled={isUploading}
                        />
                        <p className="mt-1 text-xs text-folio-muted">JPG, PNG o GIF. Máximo 2MB.</p>
                    </div>
                </CardContent>
            </Card>

            {/* Profile Info */}
            <Card className="border-folio-border">
                <CardHeader>
                    <CardTitle className="text-lg">Información del perfil</CardTitle>
                    <CardDescription>
                        Tu username es <span className="font-medium">@{username}</span> y no se puede cambiar
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="display_name">Nombre para mostrar</Label>
                            <Input
                                id="display_name"
                                type="text"
                                {...register("display_name")}
                            />
                            {errors.display_name && (
                                <p className="text-xs text-destructive">{errors.display_name.message}</p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="bio">Bio</Label>
                            <textarea
                                id="bio"
                                rows={3}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                placeholder="Contá algo sobre vos..."
                                {...register("bio")}
                            />
                            {errors.bio && (
                                <p className="text-xs text-destructive">{errors.bio.message}</p>
                            )}
                        </div>

                        <div className="flex items-center gap-3">
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? "Guardando..." : "Guardar cambios"}
                            </Button>
                            {isSaved && (
                                <p className="text-sm text-green-600">✓ Cambios guardados</p>
                            )}
                        </div>
                    </form>
                </CardContent>
            </Card>

            {/* MercadoPago Card */}
            <Card className="border-folio-border">
                <CardHeader>
                    <CardTitle className="text-lg">Pagos y monetización</CardTitle>
                    <CardDescription>
                        Configurá tu cuenta para poder cobrar por tus obras en FOLIO Press
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <MPConnectButton mpConnected={mpConnected} />
                </CardContent>
            </Card>
        </div>
    )
}
