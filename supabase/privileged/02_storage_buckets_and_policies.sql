-- ==============================================================================
-- AGROMATCH — SCRIPT PRIVILEGIADO 02: HARDENING DE STORAGE BUCKETS Y OBJECTS
--             (R-02 / H-02 / P1 / H-11)
-- ==============================================================================
-- CLASIFICACIÓN DE EJECUCIÓN:
--   NO pertenece a `supabase/migrations/` porque `storage.buckets` y `storage.objects`
--   pertenecen al rol interno `supabase_storage_admin` en Supabase Cloud.
--   Mezclar DDL de `storage.objects` con migraciones `public.*` expone a `42501:
--   must be owner of table objects` en CLI/CI y provoca rollback total de P0.
--
-- PROCEDIMIENTO OFICIAL COMPATIBLE CON SUPABASE CLOUD (elegir una opción):
--   Opción A (SQL Editor de Supabase Dashboard):
--     Ejecutar este script desde Dashboard > SQL Editor tras `supabase db push`.
--     No ejecuta `ALTER TABLE storage.objects` (RLS ya viene habilitado por defecto)
--     ni borra políticas ajenas sin auditoría previa.
--   Opción B (Interfaz oficial Dashboard > Storage):
--     1. En Storage > Buckets (`product-images` y `avatars`): fijar límite 5 MB
--        (5242880 bytes) y tipos MIME permitidos: image/jpeg, image/png, image/webp.
--     2. En Storage > Policies: inspeccionar y eliminar manualmente cualquier política
--        heredada permisiva para `product-images` / `avatars` y crear exactamente
--        las políticas SELECT/INSERT/UPDATE/DELETE equivalentes descritas abajo.
-- ==============================================================================

BEGIN;

-- 1. Configurar límites de tamaño (5 MB) y MIME estrictos en los buckets de AgroMatch
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
    ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Auditoría diagnóstica de políticas previas no pertenecientes a AgroMatch
--    (no se eliminan automáticamente políticas ajenas sin inspección humana).
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT policyname, cmd, roles, qual, with_check
        FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename = 'objects'
          AND policyname NOT LIKE 'agromatch\_storage\_%' ESCAPE '\'
    LOOP
        RAISE NOTICE 'Auditoría Storage preexistente -> policy: %, cmd: %, roles: %, qual: %, with_check: %',
            pol.policyname, pol.cmd, pol.roles, pol.qual, pol.with_check;
    END LOOP;
END
$$;

-- 3. Reemplazo limpio únicamente de políticas propias `agromatch_storage_*`
DROP POLICY IF EXISTS "agromatch_storage_public_read" ON storage.objects;
DROP POLICY IF EXISTS "agromatch_storage_auth_upload_own" ON storage.objects;
DROP POLICY IF EXISTS "agromatch_storage_auth_update_own" ON storage.objects;
DROP POLICY IF EXISTS "agromatch_storage_auth_delete_own" ON storage.objects;
DROP POLICY IF EXISTS "agromatch_storage_restrict_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "agromatch_storage_restrict_update_own" ON storage.objects;
DROP POLICY IF EXISTS "agromatch_storage_restrict_delete_own" ON storage.objects;

-- Lectura pública controlada únicamente para imágenes en los buckets de AgroMatch
CREATE POLICY "agromatch_storage_public_read"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id IN ('product-images', 'avatars'));

-- Subida autenticada restringida a prefijo exacto del usuario (LIKE ESCAPE '\' + regex sin traversal)
CREATE POLICY "agromatch_storage_auth_upload_own"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
        (
            (
                bucket_id = 'product-images'
                AND name LIKE 'cosechas/' || auth.uid()::text || '\_%' ESCAPE '\'
                AND lower(name) ~ ('^cosechas/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
            )
            OR (
                bucket_id = 'avatars'
                AND name LIKE 'perfiles/' || auth.uid()::text || '\_%' ESCAPE '\'
                AND lower(name) ~ ('^perfiles/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
            )
        )
    );

-- Actualización y eliminación restringidas estrictamente al propietario y ruta válida
CREATE POLICY "agromatch_storage_auth_update_own"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (bucket_id IN ('product-images', 'avatars') AND owner = auth.uid())
    WITH CHECK (
        bucket_id IN ('product-images', 'avatars')
        AND owner = auth.uid()
        AND (
            (
                bucket_id = 'product-images'
                AND name LIKE 'cosechas/' || auth.uid()::text || '\_%' ESCAPE '\'
                AND lower(name) ~ ('^cosechas/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
            )
            OR (
                bucket_id = 'avatars'
                AND name LIKE 'perfiles/' || auth.uid()::text || '\_%' ESCAPE '\'
                AND lower(name) ~ ('^perfiles/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
            )
        )
    );

CREATE POLICY "agromatch_storage_auth_delete_own"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id IN ('product-images', 'avatars') AND owner = auth.uid());

-- 4. Barrera AS RESTRICTIVE (H-02): neutraliza cualquier política PERMISSIVE preexistente
--    evaluada con OR sobre `product-images` y `avatars` sin afectar otros buckets ajenos.
CREATE POLICY "agromatch_storage_restrict_insert_own"
    ON storage.objects
    AS RESTRICTIVE
    FOR INSERT
    TO public
    WITH CHECK (
        bucket_id NOT IN ('product-images', 'avatars')
        OR COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
        OR current_user IN ('service_role', 'postgres', 'supabase_admin', 'supabase_storage_admin')
        OR (
            current_user = 'authenticated'
            AND auth.uid() IS NOT NULL
            AND (
                (
                    bucket_id = 'product-images'
                    AND name LIKE 'cosechas/' || auth.uid()::text || '\_%' ESCAPE '\'
                    AND lower(name) ~ ('^cosechas/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
                )
                OR (
                    bucket_id = 'avatars'
                    AND name LIKE 'perfiles/' || auth.uid()::text || '\_%' ESCAPE '\'
                    AND lower(name) ~ ('^perfiles/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
                )
            )
        )
    );

CREATE POLICY "agromatch_storage_restrict_update_own"
    ON storage.objects
    AS RESTRICTIVE
    FOR UPDATE
    TO public
    USING (
        bucket_id NOT IN ('product-images', 'avatars')
        OR COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
        OR current_user IN ('service_role', 'postgres', 'supabase_admin', 'supabase_storage_admin')
        OR (current_user = 'authenticated' AND auth.uid() IS NOT NULL AND owner = auth.uid())
    )
    WITH CHECK (
        bucket_id NOT IN ('product-images', 'avatars')
        OR COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
        OR current_user IN ('service_role', 'postgres', 'supabase_admin', 'supabase_storage_admin')
        OR (
            current_user = 'authenticated'
            AND auth.uid() IS NOT NULL
            AND owner = auth.uid()
            AND (
                (
                    bucket_id = 'product-images'
                    AND name LIKE 'cosechas/' || auth.uid()::text || '\_%' ESCAPE '\'
                    AND lower(name) ~ ('^cosechas/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
                )
                OR (
                    bucket_id = 'avatars'
                    AND name LIKE 'perfiles/' || auth.uid()::text || '\_%' ESCAPE '\'
                    AND lower(name) ~ ('^perfiles/' || auth.uid()::text || '_[0-9a-f-]+\.(jpg|jpeg|png|webp)$')
                )
            )
        )
    );

CREATE POLICY "agromatch_storage_restrict_delete_own"
    ON storage.objects
    AS RESTRICTIVE
    FOR DELETE
    TO public
    USING (
        bucket_id NOT IN ('product-images', 'avatars')
        OR COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
        OR current_user IN ('service_role', 'postgres', 'supabase_admin', 'supabase_storage_admin')
        OR (current_user = 'authenticated' AND auth.uid() IS NOT NULL AND owner = auth.uid())
    );

COMMIT;
