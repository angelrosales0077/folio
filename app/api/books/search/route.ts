import { NextRequest, NextResponse } from "next/server"
import { searchBooks } from "@/lib/open-library"

export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl
    const query = searchParams.get("q")

    if (!query || query.trim().length === 0) {
        return NextResponse.json(
            { error: "El parámetro 'q' es requerido" },
            { status: 400 }
        )
    }

    try {
        const books = await searchBooks(query.trim())
        return NextResponse.json(books)
    } catch {
        return NextResponse.json(
            { error: "Error al buscar libros" },
            { status: 500 }
        )
    }
}
