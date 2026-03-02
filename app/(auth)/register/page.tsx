"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod/v4"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const registerSchema = z.object({
    username: z
        .string()
        .min(3, "Mínimo 3 caracteres")
        .max(20, "Máximo 20 caracteres")
        .regex(
            /^[a-zA-Z0-9_]+$/,
            "Solo letras, números y guión bajo"
        ),
    email: z.email("Email inválido"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
})

type RegisterFormData = z.infer<typeof registerSchema>

export default function RegisterPage() {
    const router = useRouter()
    const [serverError, setServerError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
    })

    async function onSubmit(data: RegisterFormData) {
        setIsLoading(true)
        setServerError(null)

        const supabase = createClient()

        // Check if username is already taken
        const { data: existingUser } = await supabase
            .from("profiles")
            .select("username")
            .eq("username", data.username)
            .single()

        if (existingUser) {
            setServerError("Ese nombre de usuario ya está en uso")
            setIsLoading(false)
            return
        }

        // Create the user in Supabase Auth
        const { error } = await supabase.auth.signUp({
            email: data.email,
            password: data.password,
            options: {
                data: {
                    display_name: data.username,
                },
            },
        })

        if (error) {
            if (error.message.includes("already registered")) {
                setServerError("Ese email ya tiene una cuenta registrada")
            } else {
                setServerError(error.message)
            }
            setIsLoading(false)
            return
        }

        // Update the profile with the chosen username
        // (the trigger creates one with email prefix, we override it)
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
            await supabase
                .from("profiles")
                .update({ username: data.username, display_name: data.username })
                .eq("id", user.id)
        }

        router.push("/dashboard")
        router.refresh()
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-folio-bg px-4">
            <Card className="w-full max-w-md border-folio-border">
                <CardHeader className="text-center">
                    <Link href="/" className="mx-auto mb-2 font-serif text-2xl font-bold text-folio-fg">
                        FOLIO
                    </Link>
                    <CardTitle className="text-xl">Crear cuenta</CardTitle>
                    <CardDescription>Unite a FOLIO y empezá a construir tu perfil literario</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                        {serverError && (
                            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                {serverError}
                            </div>
                        )}

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="username">Nombre de usuario</Label>
                            <Input
                                id="username"
                                type="text"
                                placeholder="tu_username"
                                {...register("username")}
                            />
                            {errors.username && (
                                <p className="text-xs text-destructive">{errors.username.message}</p>
                            )}
                            <p className="text-xs text-muted-foreground">
                                3-20 caracteres. Solo letras, números y guión bajo.
                            </p>
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="tu@email.com"
                                {...register("email")}
                            />
                            {errors.email && (
                                <p className="text-xs text-destructive">{errors.email.message}</p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="password">Contraseña</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                {...register("password")}
                            />
                            {errors.password && (
                                <p className="text-xs text-destructive">{errors.password.message}</p>
                            )}
                        </div>

                        <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? "Creando cuenta..." : "Crear cuenta"}
                        </Button>

                        <p className="text-center text-sm text-muted-foreground">
                            ¿Ya tenés cuenta?{" "}
                            <Link href="/login" className="font-medium text-folio-accent hover:underline">
                                Iniciar sesión
                            </Link>
                        </p>
                    </form>
                </CardContent>
            </Card>
        </div>
    )
}
