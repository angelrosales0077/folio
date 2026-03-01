-- ============================================================
-- FOLIO — Schema de Base de Datos
-- ============================================================
-- Ejecutar este archivo manualmente en el SQL Editor de Supabase.
-- Asegurarse de que RLS está habilitado en todas las tablas.
-- ============================================================

-- ============================================================
-- 1. TABLAS
-- ============================================================

-- USUARIOS
CREATE TABLE profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username text UNIQUE NOT NULL,
  display_name text,
  bio text,
  avatar_url text,
  stripe_account_id text,
  is_pro boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- ESTANTE DE LIBROS (tracking estilo Letterboxd)
CREATE TABLE shelf_entries (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  ol_work_id text,
  title text NOT NULL,
  author text,
  cover_url text,
  status text CHECK (status IN ('read', 'reading', 'want_to_read', 'abandoned')),
  rating int CHECK (rating BETWEEN 1 AND 5),
  date_started date,
  date_finished date,
  private_notes text,
  created_at timestamptz DEFAULT now()
);

-- RESEÑAS PÚBLICAS
CREATE TABLE reviews (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  shelf_entry_id uuid REFERENCES shelf_entries(id),
  ol_work_id text,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  content text NOT NULL,
  is_public boolean DEFAULT true,
  read_count int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- OBRAS PROPIAS (FOLIO PRESS)
CREATE TABLE works (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  cover_url text,
  genre text,
  type text CHECK (type IN ('novel', 'short_story', 'poetry', 'essay', 'other')),
  status text CHECK (status IN ('draft', 'published', 'serialized')),
  price_type text CHECK (price_type IN ('free', 'fixed', 'pay_what_you_want')),
  price_amount numeric(10,2) DEFAULT 0,
  price_minimum numeric(10,2) DEFAULT 0,
  content text,
  total_chapters int DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  published_at timestamptz
);

-- CAPÍTULOS (para obras serializadas)
CREATE TABLE chapters (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  work_id uuid REFERENCES works(id) ON DELETE CASCADE NOT NULL,
  chapter_number int NOT NULL,
  title text,
  content text NOT NULL,
  is_published boolean DEFAULT false,
  published_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- COMPRAS / ACCESO A OBRAS
CREATE TABLE purchases (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  buyer_id uuid REFERENCES profiles(id) NOT NULL,
  work_id uuid REFERENCES works(id) NOT NULL,
  amount_paid numeric(10,2),
  stripe_payment_intent_id text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(buyer_id, work_id)
);

-- SISTEMA SOCIAL
CREATE TABLE follows (
  follower_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  following_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (follower_id, following_id)
);

-- LISTAS TEMÁTICAS
CREATE TABLE lists (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  is_public boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE list_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  list_id uuid REFERENCES lists(id) ON DELETE CASCADE NOT NULL,
  ol_work_id text,
  work_id uuid REFERENCES works(id),
  title text NOT NULL,
  position int,
  added_at timestamptz DEFAULT now()
);

-- ACTIVIDAD (para el feed)
CREATE TABLE activity_feed (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type text CHECK (type IN (
    'finished_book', 'started_book', 'added_to_shelf',
    'published_review', 'published_work', 'new_chapter',
    'created_list'
  )),
  payload jsonb,
  created_at timestamptz DEFAULT now()
);


-- ============================================================
-- 2. ÍNDICES
-- ============================================================

-- user_id en todas las tablas relevantes (consultas por usuario)
CREATE INDEX idx_shelf_entries_user_id ON shelf_entries(user_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_works_author_id ON works(author_id);
CREATE INDEX idx_purchases_buyer_id ON purchases(buyer_id);
CREATE INDEX idx_lists_user_id ON lists(user_id);
CREATE INDEX idx_list_items_list_id ON list_items(list_id);
CREATE INDEX idx_activity_feed_user_id ON activity_feed(user_id);

-- Slugs (lookups por URL pública)
CREATE INDEX idx_reviews_slug ON reviews(slug);
CREATE INDEX idx_works_slug ON works(slug);

-- Open Library ID (búsqueda por libro externo)
CREATE INDEX idx_shelf_entries_ol_work_id ON shelf_entries(ol_work_id);

-- Feed cronológico
CREATE INDEX idx_activity_feed_created_at ON activity_feed(created_at DESC);

-- Follows: búsqueda de seguidores y seguidos
CREATE INDEX idx_follows_follower_id ON follows(follower_id);
CREATE INDEX idx_follows_following_id ON follows(following_id);

-- Purchases: búsqueda por obra
CREATE INDEX idx_purchases_work_id ON purchases(work_id);

-- Chapters: búsqueda por obra + número
CREATE INDEX idx_chapters_work_id ON chapters(work_id);


-- ============================================================
-- 3. HABILITAR ROW LEVEL SECURITY EN TODAS LAS TABLAS
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE shelf_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE works ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- 4. POLÍTICAS RLS
-- ============================================================

-- -------------------------
-- PROFILES
-- -------------------------
-- Cualquiera puede ver perfiles públicos
CREATE POLICY "Perfiles visibles para todos"
  ON profiles FOR SELECT
  USING (true);

-- Solo el dueño puede actualizar su perfil
CREATE POLICY "Usuarios actualizan su propio perfil"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Inserción manejada por el trigger (ver sección 5)
-- Pero permitimos que el propio usuario pueda insertar por si acaso
CREATE POLICY "Usuarios crean su propio perfil"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- -------------------------
-- SHELF_ENTRIES
-- -------------------------
-- Lectura pública de estantes (excepto private_notes, que se filtra a nivel de query)
CREATE POLICY "Estantes visibles para todos"
  ON shelf_entries FOR SELECT
  USING (true);

-- Solo el dueño puede insertar en su estante
CREATE POLICY "Usuarios agregan a su propio estante"
  ON shelf_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Solo el dueño puede actualizar sus entradas
CREATE POLICY "Usuarios actualizan su propio estante"
  ON shelf_entries FOR UPDATE
  USING (auth.uid() = user_id);

-- Solo el dueño puede eliminar sus entradas
CREATE POLICY "Usuarios eliminan de su propio estante"
  ON shelf_entries FOR DELETE
  USING (auth.uid() = user_id);

-- -------------------------
-- REVIEWS
-- -------------------------
-- Solo reseñas públicas son visibles para todos
CREATE POLICY "Reseñas públicas visibles para todos"
  ON reviews FOR SELECT
  USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Usuarios crean sus propias reseñas"
  ON reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuarios actualizan sus propias reseñas"
  ON reviews FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuarios eliminan sus propias reseñas"
  ON reviews FOR DELETE
  USING (auth.uid() = user_id);

-- -------------------------
-- WORKS
-- -------------------------
-- Solo obras publicadas son visibles públicamente; drafts solo para el autor
CREATE POLICY "Obras publicadas visibles para todos"
  ON works FOR SELECT
  USING (status = 'published' OR status = 'serialized' OR auth.uid() = author_id);

CREATE POLICY "Autores crean sus propias obras"
  ON works FOR INSERT
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Autores actualizan sus propias obras"
  ON works FOR UPDATE
  USING (auth.uid() = author_id);

CREATE POLICY "Autores eliminan sus propias obras"
  ON works FOR DELETE
  USING (auth.uid() = author_id);

-- -------------------------
-- CHAPTERS
-- -------------------------
-- Capítulos publicados son visibles; no publicados solo para el autor
CREATE POLICY "Capítulos publicados visibles para todos"
  ON chapters FOR SELECT
  USING (
    is_published = true
    OR auth.uid() = (SELECT author_id FROM works WHERE works.id = chapters.work_id)
  );

CREATE POLICY "Autores crean capítulos en sus obras"
  ON chapters FOR INSERT
  WITH CHECK (
    auth.uid() = (SELECT author_id FROM works WHERE works.id = chapters.work_id)
  );

CREATE POLICY "Autores actualizan capítulos de sus obras"
  ON chapters FOR UPDATE
  USING (
    auth.uid() = (SELECT author_id FROM works WHERE works.id = chapters.work_id)
  );

CREATE POLICY "Autores eliminan capítulos de sus obras"
  ON chapters FOR DELETE
  USING (
    auth.uid() = (SELECT author_id FROM works WHERE works.id = chapters.work_id)
  );

-- -------------------------
-- PURCHASES
-- -------------------------
-- Un usuario puede ver sus propias compras
CREATE POLICY "Usuarios ven sus propias compras"
  ON purchases FOR SELECT
  USING (auth.uid() = buyer_id);

-- Los autores también pueden ver compras de sus obras (para métricas)
CREATE POLICY "Autores ven compras de sus obras"
  ON purchases FOR SELECT
  USING (
    auth.uid() = (SELECT author_id FROM works WHERE works.id = purchases.work_id)
  );

-- Las compras se crean vía API/webhook (service role), pero permitimos
-- por si se necesita desde el cliente autenticado
CREATE POLICY "Usuarios registran sus propias compras"
  ON purchases FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

-- -------------------------
-- FOLLOWS
-- -------------------------
-- Follows son públicos (para ver seguidores/siguiendo)
CREATE POLICY "Follows visibles para todos"
  ON follows FOR SELECT
  USING (true);

CREATE POLICY "Usuarios crean sus propios follows"
  ON follows FOR INSERT
  WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Usuarios eliminan sus propios follows"
  ON follows FOR DELETE
  USING (auth.uid() = follower_id);

-- -------------------------
-- LISTS
-- -------------------------
-- Listas públicas son visibles; privadas solo para el dueño
CREATE POLICY "Listas públicas visibles para todos"
  ON lists FOR SELECT
  USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Usuarios crean sus propias listas"
  ON lists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuarios actualizan sus propias listas"
  ON lists FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuarios eliminan sus propias listas"
  ON lists FOR DELETE
  USING (auth.uid() = user_id);

-- -------------------------
-- LIST_ITEMS
-- -------------------------
-- Items visibles si la lista es pública o si el usuario es el dueño
CREATE POLICY "Items de listas públicas visibles"
  ON list_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM lists
      WHERE lists.id = list_items.list_id
      AND (lists.is_public = true OR lists.user_id = auth.uid())
    )
  );

CREATE POLICY "Usuarios agregan items a sus listas"
  ON list_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM lists
      WHERE lists.id = list_items.list_id
      AND lists.user_id = auth.uid()
    )
  );

CREATE POLICY "Usuarios actualizan items de sus listas"
  ON list_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM lists
      WHERE lists.id = list_items.list_id
      AND lists.user_id = auth.uid()
    )
  );

CREATE POLICY "Usuarios eliminan items de sus listas"
  ON list_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM lists
      WHERE lists.id = list_items.list_id
      AND lists.user_id = auth.uid()
    )
  );

-- -------------------------
-- ACTIVITY_FEED
-- -------------------------
-- Actividad es pública (para el feed de la comunidad)
CREATE POLICY "Actividad visible para todos"
  ON activity_feed FOR SELECT
  USING (true);

CREATE POLICY "Usuarios crean su propia actividad"
  ON activity_feed FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuarios eliminan su propia actividad"
  ON activity_feed FOR DELETE
  USING (auth.uid() = user_id);


-- ============================================================
-- 5. TRIGGER: Auto-crear perfil cuando se registra un usuario
-- ============================================================

-- Función que se ejecuta al insertar en auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    -- Genera un username temporal basado en el email
    COALESCE(
      SPLIT_PART(NEW.email, '@', 1),
      'user_' || LEFT(NEW.id::text, 8)
    ),
    COALESCE(
      NEW.raw_user_meta_data ->> 'display_name',
      SPLIT_PART(NEW.email, '@', 1)
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger que ejecuta la función al crear un usuario
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ============================================================
-- 6. NOTA SOBRE PRIVATE_NOTES
-- ============================================================
-- Las private_notes en shelf_entries están protegidas a nivel de query,
-- no a nivel de columna (PostgreSQL no tiene column-level RLS).
-- En las queries del servidor, usar:
--
--   SELECT id, user_id, title, author, status, rating, ...
--     CASE WHEN user_id = auth.uid() THEN private_notes ELSE NULL END
--       AS private_notes
--   FROM shelf_entries
--
-- Alternativamente, crear una VIEW que filtre la columna:

CREATE OR REPLACE VIEW public_shelf_entries AS
SELECT
  id, user_id, ol_work_id, title, author, cover_url,
  status, rating, date_started, date_finished, created_at,
  CASE WHEN user_id = auth.uid() THEN private_notes ELSE NULL END AS private_notes
FROM shelf_entries;
