import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect("/feed")
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Minimal Nav */}
      <header className="border-b border-folio-border">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <span className="font-serif text-xl font-bold text-folio-fg">FOLIO</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Iniciar sesión</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">Crear cuenta</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-24">
        <div className="max-w-2xl text-center">
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
            Tu vida literaria,
            <br />
            <span className="text-folio-accent">en un solo lugar.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-lg text-lg text-folio-muted">
            Llevá un registro de cada libro que leés, escribí y publicá tus propias obras,
            y conectá con una comunidad de lectores y escritores.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" asChild>
              <Link href="/register">Crear cuenta gratis</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/explore">Ver cómo funciona</Link>
            </Button>
          </div>

          <p className="mt-12 font-serif text-sm italic text-folio-muted">
            Lee. Escribe. Publica. Deja rastro.
          </p>
        </div>
      </main>

      {/* Features */}
      <section className="border-t border-folio-border bg-white py-16">
        <div className="mx-auto max-w-5xl px-4">
          <div className="grid gap-8 sm:grid-cols-3">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-folio-accent/10 text-2xl">
                📚
              </div>
              <h3 className="text-base font-semibold">Tracking de lectura</h3>
              <p className="mt-1 text-sm text-folio-muted">
                Registrá cada libro con estado, rating y notas privadas. Tu estante, tu historia.
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-folio-accent/10 text-2xl">
                ✍️
              </div>
              <h3 className="text-base font-semibold">Publicación independiente</h3>
              <p className="mt-1 text-sm text-folio-muted">
                Escribí y publicá tus obras directamente. Gratis o con el precio que vos elijas.
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-folio-accent/10 text-2xl">
                🤝
              </div>
              <h3 className="text-base font-semibold">Comunidad literaria</h3>
              <p className="mt-1 text-sm text-folio-muted">
                Seguí a otros lectores, descubrí reseñas y encontrá tu próxima lectura.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-folio-border py-6">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="font-serif text-sm italic text-folio-muted">
            Lee. Escribe. Publica. Deja rastro.
          </p>
        </div>
      </footer>
    </div>
  )
}
