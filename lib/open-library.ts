// ============================================================
// FOLIO — Open Library API wrapper
// ============================================================

export interface OpenLibraryBook {
    ol_work_id: string
    title: string
    author: string | null
    cover_url: string | null
}

interface OpenLibrarySearchDoc {
    key: string           // e.g. "/works/OL45804W"
    title: string
    author_name?: string[]
    cover_i?: number
}

interface OpenLibrarySearchResponse {
    numFound: number
    docs: OpenLibrarySearchDoc[]
}

/**
 * Busca libros en Open Library.
 * Devuelve un array tipado con ol_work_id, title, author, cover_url.
 */
export async function searchBooks(query: string): Promise<OpenLibraryBook[]> {
    const encoded = encodeURIComponent(query)
    const url = `https://openlibrary.org/search.json?q=${encoded}&limit=10`

    const res = await fetch(url)

    if (!res.ok) {
        throw new Error(`Open Library API error: ${res.status}`)
    }

    const data: OpenLibrarySearchResponse = await res.json()

    return data.docs.map((doc) => ({
        ol_work_id: doc.key.replace("/works/", ""),
        title: doc.title,
        author: doc.author_name?.[0] ?? null,
        cover_url: doc.cover_i
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
            : null,
    }))
}
