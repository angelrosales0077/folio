-- Agregar columna view_count a works si no existe
ALTER TABLE "public"."works" ADD COLUMN IF NOT EXISTS "view_count" integer DEFAULT 0;

-- Function to increment view_count
CREATE OR REPLACE FUNCTION increment_work_view_count(p_slug text)
RETURNS void AS $$
BEGIN
  UPDATE works
  SET view_count = view_count + 1
  WHERE slug = p_slug;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
