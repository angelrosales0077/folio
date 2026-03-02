"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"

interface PurchaseButtonProps {
    work: any
    currentUser: any | null
    hasAccess: boolean
}

export default function PurchaseButton({ work, currentUser, hasAccess }: PurchaseButtonProps) {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [amount, setAmount] = useState<number>(work.price_minimum || 0)

    const authorProfile = work.profiles
    const authorConnected = authorProfile && authorProfile.mp_connected

    const handleCheckout = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!currentUser) {
            router.push(`/login?redirect=/work/${work.slug}`)
            return
        }

        setLoading(true)

        try {
            const finalAmount = work.price_type === 'fixed' ? work.price_amount : amount

            const response = await fetch("/api/mp/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    work_id: work.id,
                    amount: finalAmount
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                console.error("Error from checkout API:", data.error)
                alert(data.error || "Ocurrió un error al procesar el pago.")
                setLoading(false)
                return
            }

            // Redirect to MercadoPago init_point
            if (data.init_point) {
                window.location.href = data.init_point
            }
        } catch (error) {
            console.error(error)
            alert("No se pudo iniciar el pago. Intente de nuevo.")
            setLoading(false)
        }
    }

    if (hasAccess) {
        return (
            <div className="space-y-3">
                <p className="text-sm text-emerald-700 font-medium">✓ Ya tenés acceso a esta obra</p>
                <Button className="w-full bg-folio-accent text-white" size="lg" asChild>
                    <Link href={`/work/${work.slug}/read`}>Leer ahora</Link>
                </Button>
            </div>
        )
    }

    if (work.price_type === 'free') {
        return (
            <div className="space-y-4">
                <Button className="w-full bg-folio-accent text-white" size="lg" asChild>
                    <Link href={`/work/${work.slug}/read`}>Leer gratis</Link>
                </Button>
                {!currentUser && (
                    <p className="text-sm text-amber-700 font-medium mt-2">
                        Deberás iniciar sesión para leer.
                    </p>
                )}
            </div>
        )
    }

    if (!authorConnected) {
        return (
            <div className="space-y-4">
                <Button className="w-full bg-folio-muted/10 text-folio-muted cursor-not-allowed" size="lg" disabled>
                    El autor aún no configuró sus pagos
                </Button>
            </div>
        )
    }

    return (
        <form onSubmit={handleCheckout} className="space-y-4">
            {work.price_type === 'fixed' && (
                <Button
                    type="submit"
                    className="w-full bg-folio-accent text-white gap-2"
                    size="lg"
                    disabled={loading}
                >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Comprar por ${work.price_amount.toFixed(2)}
                </Button>
            )}

            {work.price_type === 'pay_what_you_want' && (
                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <span className="text-folio-muted font-medium">$</span>
                        <Input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(Number(e.target.value))}
                            min={work.price_minimum}
                            step="0.01"
                            className="text-lg font-bold"
                            disabled={loading}
                            required
                        />
                    </div>
                    <Button
                        type="submit"
                        className="w-full bg-folio-accent text-white gap-2"
                        size="lg"
                        disabled={loading}
                    >
                        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                        Acceder
                    </Button>
                    <p className="text-xs text-folio-muted text-center mt-2">
                        El pago va directo al autor.
                    </p>
                </div>
            )}

            {!currentUser && work.price_type !== 'free' && (
                <p className="text-sm text-amber-700 font-medium mt-2">
                    Iniciá sesión para comprar esta obra.
                </p>
            )}
        </form>
    )
}
