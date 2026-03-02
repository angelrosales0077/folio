# Supabase Security Notes

## `shelf_entries.private_notes` — Exposición en perfil público

### Estado actual (MVP)

La tabla `shelf_entries` tiene una policy RLS pública (`Anyone can view public shelf entries`) que permite `SELECT` con `USING (true)`. Esto significa que **cualquier usuario puede leer todas las columnas**, incluyendo `private_notes`.

En la práctica, las notas privadas **nunca se muestran en el frontend público** porque:
- El perfil público (`/[username]`) usa `BookCard` en modo `compact`, que solo renderiza portada y título.
- La página no expone `private_notes` en ningún elemento del DOM.

Sin embargo, un usuario técnico podría consultarlas directamente via la API de Supabase.

### Riesgo

**Medio**. Las notas privadas son visibles a nivel de base de datos para cualquier usuario autenticado que haga una query directa a `shelf_entries`.

### Solución recomendada (post-MVP)

Reemplazar la policy pública `SELECT` por una más granular usando una **view** o **función RPC**:

```sql
-- Opción 1: Policy que oculta private_notes para otros usuarios
-- (RLS no puede filtrar columnas, solo filas — por lo tanto usar una view)

CREATE VIEW public_shelf_entries AS
SELECT
  id, user_id, ol_work_id, title, author, cover_url,
  status, rating, date_started, date_finished, created_at
  -- private_notes se omite intencionalmente
FROM shelf_entries;

-- Opción 2: Función RPC que devuelve datos sin notes
CREATE OR REPLACE FUNCTION get_public_shelf(target_user_id uuid)
RETURNS SETOF shelf_entries
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT id, user_id, ol_work_id, title, author, cover_url,
         status, rating, date_started, date_finished,
         NULL::text as private_notes, created_at
  FROM shelf_entries
  WHERE user_id = target_user_id;
$$;
```

### Cuándo resolver

Antes de salir a producción con usuarios reales. Para desarrollo y testing local, el approach actual es aceptable.

---

*Última actualización: 2026-03-01*
