"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react"

interface MPConnectButtonProps {
    mpConnected: boolean
}

export default function MPConnectButton({ mpConnected }: MPConnectButtonProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [isError, setIsError] = useState(false) // Optionally read from URL state if needed

    const handleConnect = () => {
        setIsLoading(true)
        window.location.href = "/api/mp/connect"
    }

    if (mpConnected) {
        return (
            <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-4 py-3 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-medium text-sm">✓ MercadoPago conectado</span>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm text-folio-muted">
                Para recibir pagos por tus obras, necesitás vincular tu cuenta de MercadoPago.
                Las transferencias resultantes de ventas irán de manera totalmente automática
                y al instante hacia tu cuenta, menos la comisión transaccional de plataforma.
            </p>

            <Button
                onClick={handleConnect}
                disabled={isLoading}
                className="w-fit bg-[#009EE3] hover:bg-[#0089C5] text-white"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Redirigiendo a MercadoPago...
                    </>
                ) : isError ? (
                    <>
                        <AlertCircle className="mr-2 h-4 w-4" />
                        Reconectar MercadoPago
                    </>
                ) : (
                    "Conectar MercadoPago para cobrar"
                )}
            </Button>
        </div>
    )
}
