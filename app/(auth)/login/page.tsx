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

const loginSchema = z.object({
    email: z.email("Email inválido"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginPage() {
    const router = useRouter()
    const [serverError, setServerError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
    })

    async function onSubmit(data: LoginFormData) {
        setIsLoading(true)
        setServerError(null)

        const supabase = createClient()
        const { error } = await supabase.auth.signInWithPassword({
            email: data.email,
            password: data.password,
        })

        if (error) {
            setServerError(
                error.message === "Invalid login credentials"
                    ? "Email o contraseña incorrectos"
                    : error.message
            )
            setIsLoading(false)
            return
        }

        router.push("/feed")
        router.refresh()
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-folio-bg px-4">
            <Card className="w-full max-w-md border-folio-border">
                <CardHeader className="text-center">
                    <Link href="/" className="mx-auto mb-2 font-serif text-2xl font-bold text-folio-fg">
                        FOLIO
                    </Link>
                    <CardTitle className="text-xl">Iniciar sesión</CardTitle>
                    <CardDescription>Ingresá tu email y contraseña para continuar</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                        {serverError && (
                            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                {serverError}
                            </div>
                        )}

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
                            {isLoading ? "Ingresando..." : "Iniciar sesión"}
                        </Button>

                        <p className="text-center text-sm text-muted-foreground">
                            ¿No tenés cuenta?{" "}
                            <Link href="/register" className="font-medium text-folio-accent hover:underline">
                                Crear cuenta
                            </Link>
                        </p>
                    </form>
                </CardContent>
            </Card>
        </div>
    )
}
