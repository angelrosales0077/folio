"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { createClient } from "@/lib/supabase/client"
import { generateReviewSlug } from "@/lib/utils/slugify"

import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

// ── Schema Validation ─────────────────────────────────────────

const formSchema = z.object({
    title: z.string().min(1, "El título es requerido").max(120, "Máximo 120 caracteres"),
    description: z.string().max(500, "Máximo 500 caracteres").optional(),
    genre: z.string().min(1, "Seleccioná un género"),
    type: z.enum(["novel", "short_story", "poetry", "essay", "other"]),
    status: z.enum(["published", "draft"]),
    price_type: z.enum(["free", "fixed", "pay_what_you_want"]),
    price_amount: z.coerce.number().min(0),
    price_minimum: z.coerce.number().min(0),
}).refine(data => {
    if (data.price_type === "fixed" && (data.price_amount === undefined || data.price_amount < 0.99)) {
        return false
    }
    return true
}, {
    message: "El precio mínimo para una obra de pago es $0.99",
    path: ["price_amount"]
})

// ── Constants ──────────────────────────────────────────────────

const GENRES = [
    "Ficción", "No ficción", "Poesía", "Cuento", "Ensayo", "Novela gráfica", "Otro"
]

const TYPES = [
    { value: "novel", label: "Novela" },
    { value: "short_story", label: "Cuento Corto" },
    { value: "poetry", label: "Poesía" },
    { value: "essay", label: "Ensayo" },
    { value: "other", label: "Otro" },
]

export default function NewWorkPage() {
    const router = useRouter()
    const supabase = createClient()
    const [saving, setSaving] = useState(false)

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema) as any,
        defaultValues: {
            title: "",
            description: "",
            genre: "",
            type: "novel",
            status: "draft",
            price_type: "free",
            price_amount: 0,
            price_minimum: 0,
        },
    })

    const priceType = form.watch("price_type")

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setSaving(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error("No user found")

            const { data: profile } = await supabase
                .from("profiles")
                .select("username")
                .eq("id", user.id)
                .single()

            if (!profile) throw new Error("Profile not found")

            // Generar slug
            const slug = generateReviewSlug(values.title, profile.username)

            // Adjust prices based on price_type selection
            let finalPriceAmount = 0
            let finalPriceMinimum = 0

            if (values.price_type === "fixed") {
                finalPriceAmount = values.price_amount || 0
                finalPriceMinimum = values.price_amount || 0
            } else if (values.price_type === "pay_what_you_want") {
                finalPriceAmount = 0 // Base is free/variable
                finalPriceMinimum = values.price_minimum || 0
            }

            const { data, error } = await supabase
                .from("works")
                .insert({
                    author_id: user.id,
                    title: values.title,
                    description: values.description || null,
                    genre: values.genre,
                    type: values.type,
                    status: values.status,
                    price_type: values.price_type,
                    price_amount: finalPriceAmount,
                    price_minimum: finalPriceMinimum,
                    slug: slug,
                    // If publishing straight away, set published_at
                    published_at: values.status === "published" ? new Date().toISOString() : null
                })
                .select()
                .single()

            if (error) throw error

            // Redirect to editor using the new object's ID
            router.push(`/dashboard/works/${data.id}/edit`)
        } catch (error) {
            console.error(error)
            setSaving(false)
        }
    }

    return (
        <div className="mx-auto max-w-2xl py-8 px-4 sm:px-0">
            <h1 className="font-serif text-3xl font-bold text-folio-fg mb-2">Publicar nueva obra</h1>
            <p className="text-folio-muted mb-8">
                Configurá los detalles básicos de tu obra. Después vas a poder escribir el contenido.
            </p>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">

                    {/* Basic Info */}
                    <div className="space-y-4 rounded-lg border border-folio-border bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-semibold text-folio-fg border-b border-folio-border pb-2">
                            Información Básica
                        </h2>

                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Título de la obra</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Ej: Cien Años de Soledad" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Descripción / Sinopsis (Opcional)</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="De qué trata la obra..."
                                            className="resize-none"
                                            {...field}
                                            rows={4}
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Máximo 500 caracteres. Aparecerá en la página pública de la obra.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <FormField
                                control={form.control}
                                name="genre"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Género</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Seleccionar género" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {GENRES.map(genre => (
                                                    <SelectItem key={genre} value={genre}>{genre}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Estructura / Tipo</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Seleccionar tipo" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {TYPES.map(type => (
                                                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </div>

                    {/* Monetization */}
                    <div className="space-y-4 rounded-lg border border-folio-border bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-semibold text-folio-fg border-b border-folio-border pb-2">
                            Monetización
                        </h2>

                        <FormField
                            control={form.control}
                            name="price_type"
                            render={({ field }) => (
                                <FormItem className="space-y-3">
                                    <FormControl>
                                        <RadioGroup
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                            className="flex flex-col space-y-1"
                                        >
                                            <FormItem className="flex items-center space-x-3 space-y-0">
                                                <FormControl>
                                                    <RadioGroupItem value="free" />
                                                </FormControl>
                                                <FormLabel className="font-normal cursor-pointer">
                                                    Gratis (Cualquiera puede leer)
                                                </FormLabel>
                                            </FormItem>
                                            <FormItem className="flex items-center space-x-3 space-y-0">
                                                <FormControl>
                                                    <RadioGroupItem value="fixed" />
                                                </FormControl>
                                                <FormLabel className="font-normal cursor-pointer">
                                                    Precio fijo (Mínimo $0.99)
                                                </FormLabel>
                                            </FormItem>
                                            <FormItem className="flex items-center space-x-3 space-y-0">
                                                <FormControl>
                                                    <RadioGroupItem value="pay_what_you_want" />
                                                </FormControl>
                                                <FormLabel className="font-normal cursor-pointer">
                                                    Pago libre (Con monto mínimo sugerido, puede ser $0)
                                                </FormLabel>
                                            </FormItem>
                                        </RadioGroup>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {priceType === "fixed" && (
                            <FormField
                                control={form.control}
                                name="price_amount"
                                render={({ field }) => (
                                    <FormItem className="w-1/3">
                                        <FormLabel>Precio ($)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" min="0.99" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        {priceType === "pay_what_you_want" && (
                            <FormField
                                control={form.control}
                                name="price_minimum"
                                render={({ field }) => (
                                    <FormItem className="w-1/3">
                                        <FormLabel>Precio Mínimo Sugerido ($)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" min="0" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}
                    </div>

                    {/* Status */}
                    <div className="space-y-4 rounded-lg border border-folio-border bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-semibold text-folio-fg border-b border-folio-border pb-2">
                            Visibilidad
                        </h2>
                        <FormField
                            control={form.control}
                            name="status"
                            render={({ field }) => (
                                <FormItem className="space-y-3">
                                    <FormControl>
                                        <RadioGroup
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                            className="flex flex-col space-y-1"
                                        >
                                            <FormItem className="flex items-center space-x-3 space-y-0">
                                                <FormControl>
                                                    <RadioGroupItem value="published" />
                                                </FormControl>
                                                <FormLabel className="font-normal cursor-pointer">
                                                    <span className="font-medium">Publicar ahora</span> - Será accesible apenas guardes contenido.
                                                </FormLabel>
                                            </FormItem>
                                            <FormItem className="flex items-center space-x-3 space-y-0">
                                                <FormControl>
                                                    <RadioGroupItem value="draft" />
                                                </FormControl>
                                                <FormLabel className="font-normal cursor-pointer">
                                                    <span className="font-medium">Guardar como borrador</span> - Privado, solo vos lo ves.
                                                </FormLabel>
                                            </FormItem>
                                        </RadioGroup>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <div className="flex justify-end gap-4">
                        <Button variant="outline" type="button" onClick={() => router.back()} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={saving} className="bg-folio-accent text-white">
                            {saving ? "Creando..." : "Crear obra y editar contenido"}
                        </Button>
                    </div>

                </form>
            </Form>
        </div>
    )
}
