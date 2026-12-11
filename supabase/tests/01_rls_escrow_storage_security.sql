-- ==============================================================================
-- AGROMATCH — SUITE DE PRUEBAS DE SEGURIDAD REAL EN POSTGRESQL / pgTAP (H-09)
-- Prerrequisito Staging:
--   1. Aplicar migraciones ordinarias (`supabase/migrations/20260827...` -> `20261123...`).
--   2. Aplicar scripts privilegiados vía Supabase Dashboard > SQL Editor:
--        - `supabase/privileged/01_auth_user_profile_trigger.sql`
--        - `supabase/privileged/02_storage_buckets_and_policies.sql`
-- Ejecutar únicamente en entorno PostgreSQL / Supabase CLI o Staging aislado:
--   supabase test db
--   o: psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/01_rls_escrow_storage_security.sql
-- NO ejecutar contra producción (crea usuarios efímeros y revierte al final con ROLLBACK).
-- ==============================================================================

BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT extensions.plan(22);

-- ------------------------------------------------------------------------------
-- FIXTURES EFÍMERAS (se eliminan automáticamente con ROLLBACK al finalizar)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
    v_admin_id UUID := 'aaaa0000-0000-4000-8000-000000000001';
    v_buyer_id UUID := 'bbbb0000-0000-4000-8000-000000000002';
    v_prod1_id UUID := 'cccc0000-0000-4000-8000-000000000003';
    v_prod2_id UUID := 'dddd0000-0000-4000-8000-000000000004';
    v_prod3_id UUID := 'eeee0000-0000-4000-8000-000000000005';
    v_buyer2_id UUID := 'ffff0000-0000-4000-8000-000000000006';
BEGIN
    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
    VALUES
        (v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-admin@agromatch.local', 'hash', now(), '{"full_name":"Admin Test","role":"admin"}', now(), now()),
        (v_buyer_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-buyer1@agromatch.local', 'hash', now(), '{"full_name":"Buyer One","role":"cliente"}', now(), now()),
        (v_buyer2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-buyer2@agromatch.local', 'hash', now(), '{"full_name":"Buyer Two","role":"cliente"}', now(), now()),
        (v_prod1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-prod1@agromatch.local', 'hash', now(), '{"full_name":"Producer One","role":"productor"}', now(), now()),
        (v_prod2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-prod2@agromatch.local', 'hash', now(), '{"full_name":"Producer Two","role":"productor"}', now(), now()),
        (v_prod3_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-prod3@agromatch.local', 'hash', now(), '{"full_name":"Producer Three","role":"productor"}', now(), now())
    ON CONFLICT (id) DO NOTHING;

    -- El trigger debe haber bajado test-admin a 'cliente'; aquí lo promovemos como postgres
    UPDATE public.profiles SET role = 'admin' WHERE id = v_admin_id;
END
$$;

-- 1. H-01: Existen las 6 tablas base y las 2 tablas Escrow/Privacidad
SELECT extensions.ok(
    to_regclass('public.profiles') IS NOT NULL
    AND to_regclass('public.products') IS NOT NULL
    AND to_regclass('public.purchase_orders') IS NOT NULL
    AND to_regclass('public.chats') IS NOT NULL
    AND to_regclass('public.messages') IS NOT NULL
    AND to_regclass('public.official_market_prices') IS NOT NULL
    AND to_regclass('public.escrow_transactions') IS NOT NULL
    AND to_regclass('public.market_prices_anonymized') IS NOT NULL,
    'H-01: Todas las tablas fundacionales y de Escrow/Privacidad existen'
);

-- 2. H-05: El trigger trg_auth_user_create_profile crea el perfil aun sin sesión y degrada 'admin' en metadata a 'cliente'
SELECT extensions.is(
    (SELECT COUNT(*)::INT FROM public.profiles WHERE id IN (
        'bbbb0000-0000-4000-8000-000000000002',
        'cccc0000-0000-4000-8000-000000000003'
    )),
    2,
    'H-05: Trigger crea perfiles automáticamente desde auth.users'
);

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, raw_user_meta_data, created_at, updated_at)
VALUES (
    '99990000-0000-4000-8000-000000000009',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'spoof-admin@agromatch.local',
    'hash',
    '{"full_name":"Attacker","role":"admin"}',
    now(),
    now()
);

SELECT extensions.is(
    (SELECT role FROM public.profiles WHERE id = '99990000-0000-4000-8000-000000000009'),
    'cliente',
    'H-05: Intentar registrar role=admin por metadata fuerza cliente en BD'
);

-- 3. Seed operativo mínimo como superusuario/productor/comprador para probar aislamiento RLS
INSERT INTO public.products (id, producer_id, name, description, price_per_kg, stock_kg)
VALUES ('10000000-0000-4000-8000-000000000001', 'cccc0000-0000-4000-8000-000000000003', 'Papas Asterix', 'Lote prueba', 650, 500);

INSERT INTO public.purchase_orders (id, client_id, product_name, desired_kg, max_price_per_kg)
VALUES ('20000000-0000-4000-8000-000000000001', 'bbbb0000-0000-4000-8000-000000000002', 'Papas', 200, 700);

INSERT INTO public.chats (id, product_id, producer_id, client_id)
VALUES ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'cccc0000-0000-4000-8000-000000000003', 'bbbb0000-0000-4000-8000-000000000002');

INSERT INTO public.messages (id, chat_id, sender_id, content)
VALUES ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'bbbb0000-0000-4000-8000-000000000002', 'Mensaje privado de prueba');

-- 4-6. Pruebas como rol ANON
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);

SELECT extensions.throws_ok(
    'SELECT id FROM public.profiles LIMIT 1',
    '42501',
    NULL,
    'P0-1: anon no tiene privilegio SELECT sobre public.profiles'
);

SELECT extensions.throws_ok(
    'SELECT id FROM public.purchase_orders LIMIT 1',
    '42501',
    NULL,
    'P0-1: anon no tiene privilegio SELECT sobre public.purchase_orders'
);

SELECT extensions.throws_ok(
    'SELECT id FROM public.market_prices_anonymized LIMIT 1',
    '42501',
    NULL,
    'P0-4: anon no puede leer filas crudas de market_prices_anonymized'
);

SELECT extensions.lives_ok(
    'SELECT id, name FROM public.products LIMIT 1',
    'H-08: anon conserva lectura pública del catálogo products'
);

SELECT extensions.throws_ok(
    $$INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('avatars', 'perfiles/anon_test.png', NULL)$$,
    '42501',
    NULL,
    'H-02: anon no puede subir archivos a storage.objects'
);

RESET ROLE;

-- 7-11. Pruebas como Comprador autenticado (buyer1)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'bbbb0000-0000-4000-8000-000000000002', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT extensions.throws_ok(
    $$UPDATE public.profiles SET role = 'admin' WHERE id = 'bbbb0000-0000-4000-8000-000000000002'$$,
    '42501',
    NULL,
    'P0-2/H-08: cliente autenticado no puede escalar su role en profiles'
);

SELECT extensions.lives_ok(
    $$UPDATE public.profiles SET full_name = 'Buyer One Updated' WHERE id = 'bbbb0000-0000-4000-8000-000000000002'$$,
    'H-08: cliente autenticado sí puede actualizar full_name en su propio perfil'
);

SELECT extensions.throws_ok(
    $$INSERT INTO public.products (producer_id, name, price_per_kg, stock_kg) VALUES ('bbbb0000-0000-4000-8000-000000000002', 'Intento Comprador', 500, 10)$$,
    '42501',
    NULL,
    'H-08: comprador no puede insertar productos'
);

SELECT extensions.throws_ok(
    $$INSERT INTO public.escrow_transactions (buyer_id, producer_id, crop_type, quantity_units, price_per_unit, status)
      VALUES ('bbbb0000-0000-4000-8000-000000000002', 'bbbb0000-0000-4000-8000-000000000002', 'Papas', 100, 500, 'pending')$$,
    '42501',
    NULL,
    'P0-4: Escrow prohíbe auto-negociación (buyer_id = producer_id)'
);

SELECT extensions.throws_ok(
    $$SELECT public.delete_user_as_admin('cccc0000-0000-4000-8000-000000000003')$$,
    '42501',
    NULL,
    'P0-3: usuario no administrador no puede invocar delete_user_as_admin'
);

RESET ROLE;

-- 12-14. Pruebas como Tercero Ajeno (prod2) contra chats/messages/purchase_orders
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'dddd0000-0000-4000-8000-000000000004', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT extensions.is(
    (SELECT COUNT(*)::INT FROM public.messages WHERE chat_id = '30000000-0000-4000-8000-000000000001'),
    0,
    'H-08: tercero autenticado no puede leer mensajes ajenos'
);

SELECT extensions.throws_ok(
    $$INSERT INTO public.messages (chat_id, sender_id, content) VALUES ('30000000-0000-4000-8000-000000000001', 'dddd0000-0000-4000-8000-000000000004', 'Intrusión')$$,
    '42501',
    NULL,
    'H-08: tercero autenticado no puede inyectar mensajes en chat ajeno'
);

SELECT extensions.is(
    (WITH updated AS (
        UPDATE public.purchase_orders
        SET max_price_per_kg = 99999
        WHERE id = '20000000-0000-4000-8000-000000000001'
        RETURNING id
    ) SELECT COUNT(*)::INT FROM updated),
    0,
    'P0-1: productor no puede modificar órdenes de compra ajenas'
);

RESET ROLE;

-- 15-20. Máquina de estados Escrow, triggers ordenados (H-10), Storage path traversal (H-11)
INSERT INTO public.escrow_transactions (
    id, product_id, buyer_id, producer_id, crop_type, quantity_units, price_per_unit, status, consent_anonymized_stats
) VALUES (
    '50000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'bbbb0000-0000-4000-8000-000000000002',
    'cccc0000-0000-4000-8000-000000000003',
    'Papas',
    300,
    650,
    'pending',
    true
);

SELECT extensions.throws_ok(
    $$SELECT public.transition_escrow_status('50000000-0000-4000-8000-000000000001', 'completed')$$,
    '22023',
    NULL,
    'P0-4/H-10: transición inválida pending -> completed rechazada antes de disociar'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'bbbb0000-0000-4000-8000-000000000002', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT extensions.throws_ok(
    $$UPDATE public.escrow_transactions SET status = 'completed' WHERE id = '50000000-0000-4000-8000-000000000001'$$,
    '42501',
    NULL,
    'P0-4: cliente autenticado no puede ejecutar UPDATE directo sobre escrow_transactions'
);

SELECT extensions.throws_ok(
    $$SELECT public.transition_escrow_status('50000000-0000-4000-8000-000000000001', 'funds_held')$$,
    '42501',
    NULL,
    'P0-4: comprador no puede marcar funds_held (reservado a service_role/PSP)'
);

SELECT extensions.throws_ok(
    $$INSERT INTO storage.objects (bucket_id, name, owner)
      VALUES ('avatars', 'perfiles/bbbb0000-0000-4000-8000-000000000002/../../evil.svg', 'bbbb0000-0000-4000-8000-000000000002')$$,
    '42501',
    NULL,
    'H-02/H-11: Storage bloquea path traversal y extensión .svg no permitida'
);

RESET ROLE;

-- H-10: Verificar que aun eliminando el productor (ON DELETE SET NULL), al completar
-- el acuerdo via flujo válido, disassociate_escrow_to_market_price genera hashes NO nulos.
SELECT public.transition_escrow_status('50000000-0000-4000-8000-000000000001', 'funds_held');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'cccc0000-0000-4000-8000-000000000003', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT public.transition_escrow_status('50000000-0000-4000-8000-000000000001', 'delivered');
RESET ROLE;

DELETE FROM auth.users WHERE id = 'cccc0000-0000-4000-8000-000000000003';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'bbbb0000-0000-4000-8000-000000000002', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT public.transition_escrow_status('50000000-0000-4000-8000-000000000001', 'completed');
RESET ROLE;

SELECT extensions.ok(
    EXISTS (
        SELECT 1
        FROM public.market_prices_anonymized
        WHERE crop_type = 'Papas'
          AND producer_pseudo_hash IS NOT NULL
          AND buyer_pseudo_hash IS NOT NULL
    ),
    'H-10: Disociación produce producer_pseudo_hash y buyer_pseudo_hash no nulos incluso tras borrado de cuenta'
);

-- 21-22. Verificación de k-anonimato (supresión con k=1) y auto-eliminación admin bloqueada
SELECT extensions.is(
    (SELECT COUNT(*)::INT FROM public.get_collaborative_market_metrics('Papas', NULL, 30)),
    0,
    'H-09: RPC colaborativa suprime resultados cuando k < 3 productores independientes'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaa0000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT extensions.throws_ok(
    $$SELECT public.delete_user_as_admin('aaaa0000-0000-4000-8000-000000000001')$$,
    '22023',
    NULL,
    'P0-3: administrador autenticado no puede auto-eliminarse'
);

RESET ROLE;

SELECT * FROM extensions.finish();

ROLLBACK;
