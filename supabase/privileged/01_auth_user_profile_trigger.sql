-- ==============================================================================
-- AGROMATCH — SCRIPT PRIVILEGIADO 01: TRIGGER DE REGISTRO EN auth.users (R-02 / H-05)
-- ==============================================================================
-- CLASIFICACIÓN DE EJECUCIÓN:
--   NO pertenece a `supabase/migrations/` porque `auth.users` es propiedad del rol
--   interno `supabase_auth_admin` en Supabase Cloud. Ejecutar `DROP/CREATE TRIGGER`
--   sobre `auth.users` desde `supabase db push` (conexión `postgres`) puede fallar
--   con `ERROR: 42501: must be owner of relation users` y provocar rollback parcial.
--
-- PRERREQUISITO:
--   Haber aplicado previamente `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`
--   (que crea la función `public.handle_new_auth_user_profile()` propiedad de `postgres`).
--
-- PROCEDIMIENTO OFICIAL COMPATIBLE CON SUPABASE CLOUD (elegir una opción):
--   Opción A (Recomendada — SQL Editor de Supabase Dashboard):
--     Ejecutar este script desde Dashboard > SQL Editor (contexto administrativo
--     autorizado de la plataforma) como paso posterior a `supabase db push`.
--     Para reemplazar el trigger en el futuro sin usar `DROP TRIGGER ON auth.users`,
--     se puede ejecutar `DROP FUNCTION public.handle_new_auth_user_profile() CASCADE;`
--     o `CREATE OR REPLACE FUNCTION public.handle_new_auth_user_profile() ...`.
--   Opción B (Alternativa sin DDL sobre `auth.users`):
--     Configurar un Database Webhook / Auth Hook oficial de Supabase tras creación
--     de usuario llamando a una Edge Function o endpoint servidor con `service_role`
--     que inserte idempotente `ON CONFLICT (id) DO NOTHING` en `public.profiles`.
-- ==============================================================================

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname = 'handle_new_auth_user_profile'
    ) THEN
        RAISE EXCEPTION 'Prerrequisito faltante: ejecute primero 20261123000001_security_hardening_rls_escrow_storage.sql.'
            USING ERRCODE = '55000';
    END IF;
END
$$;

DROP TRIGGER IF EXISTS trg_auth_user_create_profile ON auth.users;
CREATE TRIGGER trg_auth_user_create_profile
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_auth_user_profile();

COMMIT;
