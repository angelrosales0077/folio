// ============================================================
// FOLIO — Database Types (matches supabase/schema.sql exactly)
// ============================================================

export interface Profile {
    id: string
    username: string
    display_name: string | null
    bio: string | null
    avatar_url: string | null
    mp_access_token: string | null
    mp_refresh_token: string | null
    mp_user_id: string | null
    mp_connected: boolean
    is_pro: boolean
    created_at: string
}

export interface ShelfEntry {
    id: string
    user_id: string
    ol_work_id: string | null
    title: string
    author: string | null
    cover_url: string | null
    status: 'read' | 'reading' | 'want_to_read' | 'abandoned' | null
    rating: number | null
    date_started: string | null
    date_finished: string | null
    private_notes: string | null
    created_at: string
}

export interface Review {
    id: string
    user_id: string
    shelf_entry_id: string | null
    ol_work_id: string | null
    title: string
    slug: string
    content: string
    is_public: boolean
    read_count: number
    created_at: string
}

export interface Work {
    id: string
    author_id: string
    title: string
    slug: string
    description: string | null
    cover_url: string | null
    genre: string | null
    type: 'novel' | 'short_story' | 'poetry' | 'essay' | 'other' | null
    status: 'draft' | 'published' | 'serialized' | null
    price_type: 'free' | 'fixed' | 'pay_what_you_want' | null
    price_amount: number
    price_minimum: number
    content: string | null
    total_chapters: number
    created_at: string
    published_at: string | null
}

export interface Chapter {
    id: string
    work_id: string
    chapter_number: number
    title: string | null
    content: string
    is_published: boolean
    published_at: string | null
    created_at: string
}

export interface Purchase {
    id: string
    buyer_id: string
    work_id: string
    amount_paid: number | null
    mp_payment_id: string | null
    created_at: string
}

export interface Follow {
    follower_id: string
    following_id: string
    created_at: string
}

export interface List {
    id: string
    user_id: string
    title: string
    description: string | null
    is_public: boolean
    created_at: string
}

export interface ListItem {
    id: string
    list_id: string
    ol_work_id: string | null
    work_id: string | null
    title: string
    position: number | null
    added_at: string
}

export type ActivityType =
    | 'finished_book'
    | 'started_book'
    | 'added_to_shelf'
    | 'published_review'
    | 'published_work'
    | 'new_chapter'
    | 'created_list'
    | 'purchased_work'

export interface ActivityFeedItem {
    id: string
    user_id: string
    type: ActivityType | null
    payload: Record<string, unknown> | null
    created_at: string
}

// ============================================================
// Supabase Database type (compatible with typed client)
// ============================================================

type TableDefinition<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
    Row: Row
    Insert: Insert
    Update: Update
}

export interface Database {
    public: {
        Tables: {
            profiles: TableDefinition<
                Profile,
                Omit<Profile, 'created_at' | 'is_pro' | 'mp_connected'> & {
                    is_pro?: boolean; created_at?: string; mp_connected?: boolean
                },
                Partial<Omit<Profile, 'id'>>
            >
            shelf_entries: TableDefinition<
                ShelfEntry,
                Omit<ShelfEntry, 'id' | 'created_at'> & { id?: string; created_at?: string },
                Partial<Omit<ShelfEntry, 'id'>>
            >
            reviews: TableDefinition<
                Review,
                Omit<Review, 'id' | 'created_at' | 'read_count' | 'is_public'> & {
                    id?: string; created_at?: string; read_count?: number; is_public?: boolean
                },
                Partial<Omit<Review, 'id'>>
            >
            works: TableDefinition<
                Work,
                Omit<Work, 'id' | 'created_at' | 'price_amount' | 'price_minimum' | 'total_chapters'> & {
                    id?: string; created_at?: string; price_amount?: number
                    price_minimum?: number; total_chapters?: number
                },
                Partial<Omit<Work, 'id'>>
            >
            chapters: TableDefinition<
                Chapter,
                Omit<Chapter, 'id' | 'created_at' | 'is_published'> & {
                    id?: string; created_at?: string; is_published?: boolean
                },
                Partial<Omit<Chapter, 'id'>>
            >
            purchases: TableDefinition<
                Purchase,
                Omit<Purchase, 'id' | 'created_at'> & { id?: string; created_at?: string },
                Partial<Omit<Purchase, 'id'>>
            >
            follows: TableDefinition<
                Follow,
                Omit<Follow, 'created_at'> & { created_at?: string },
                Partial<Follow>
            >
            lists: TableDefinition<
                List,
                Omit<List, 'id' | 'created_at' | 'is_public'> & {
                    id?: string; created_at?: string; is_public?: boolean
                },
                Partial<Omit<List, 'id'>>
            >
            list_items: TableDefinition<
                ListItem,
                Omit<ListItem, 'id' | 'added_at'> & { id?: string; added_at?: string },
                Partial<Omit<ListItem, 'id'>>
            >
            activity_feed: TableDefinition<
                ActivityFeedItem,
                Omit<ActivityFeedItem, 'id' | 'created_at'> & { id?: string; created_at?: string },
                Partial<Omit<ActivityFeedItem, 'id'>>
            >
        }
    }
}
