-- ==============================================================================
-- AGROMATCH — FASE 1 + 1.2 + 1.4: HARDENING DE SEGURIDAD RLS, INTEGRIDAD DE
--                     ROLES Y ESCROW EN ESQUEMA `public` (SUPABASE CLOUD READY)
-- Fecha Fase 1: 2026-11-23 | Remediación Fase 1.2/1.4: 2026-11-23
-- Estado: PREPARADA LOCALMENTE (NO APLICADA EN SUPABASE REMOTO)
-- Clasificación de reversión (H-03): FORWARD-ONLY (no reversible automáticamente)
-- ==============================================================================
-- OBJETIVOS DE SEGURIDAD Y COMPATIBILIDAD SUPABASE CLOUD (R-01 / R-02):
--   P0-1 / H-08: Bloqueo anónimo y ACL explícitos por columna en public.profiles;
--                hardening RLS de purchase_orders, products, chats, messages y
--                official_market_prices analizando cada consumidor de `src/`.
--   P0-2 / H-05: Inmutabilidad de profiles.role en cliente + función segura
--                `public.handle_new_auth_user_profile()` en esquema `public`.
--   P0-3:        Endurecimiento de delete_user_as_admin en BD.
--   P0-4 / H-10: Limpieza de políticas residuales en escrow_transactions y
--                market_prices_anonymized, orden determinístico de triggers
--                (trg_10 estado -> trg_20 disociación) y hash no nulo tras borrado.
--   R-01:        Preflight de `pgcrypto` + `SET search_path = public, extensions, pg_temp`
--                en `disassociate_escrow_to_market_price()` para compatibilidad real
--                con Supabase Cloud (`extensions.digest`) sin mover extensiones.
--   R-02:        Esta migración ordinaria opera EXCLUSIVAMENTE sobre `public.*` (propiedad
--                de `postgres`) para no fallar por ownership (`42501`) en `supabase db push`.
--                Las operaciones privilegiadas sobre `auth.users` y `storage.*` viven
--                desacopladas en:
--                  - `supabase/privileged/01_auth_user_profile_trigger.sql`
--                  - `supabase/privileged/02_storage_buckets_and_policies.sql`
--   H-01 / H-03: Preflight estricto de dependencias y runbook seguro PITR/snapshot.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 0. PREFLIGHT DE DEPENDENCIAS DE MIGRACIÓN Y EXTENSIÓN PGCRYPTO (H-01 / R-01)
-- Verifica esquema fundacional (20260827000000), Escrow/Privacidad (20261022000000 +
-- 20261114000001) y ubicación válida de `pgcrypto` en `public` o `extensions`.
-- ------------------------------------------------------------------------------
DO $$
DECLARE
    v_pgcrypto_schema TEXT;
BEGIN
    IF to_regclass('public.profiles') IS NULL
       OR to_regclass('public.products') IS NULL
       OR to_regclass('public.purchase_orders') IS NULL
       OR to_regclass('public.chats') IS NULL
       OR to_regclass('public.messages') IS NULL
       OR to_regclass('public.official_market_prices') IS NULL THEN
        RAISE EXCEPTION 'Dependencia faltante (H-01): ejecute primero 20260827000000_foundational_core_schema.sql.'
            USING ERRCODE = '55000';
    END IF;

    IF to_regclass('public.escrow_transactions') IS NULL
       OR to_regclass('public.market_prices_anonymized') IS NULL
       OR NOT EXISTS (
           SELECT 1
           FROM pg_proc p
           JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'public'
             AND p.proname = 'disassociate_escrow_to_market_price'
       ) THEN
        RAISE EXCEPTION 'Dependencia faltante (H-01): ejecute 20261022000000 y 20261114000001 antes de 20261123000001.'
            USING ERRCODE = '55000';
    END IF;

    SELECT n.nspname INTO v_pgcrypto_schema
    FROM pg_extension e
    JOIN pg_namespace n ON n.oid = e.extnamespace
    WHERE e.extname = 'pgcrypto';

    IF v_pgcrypto_schema IS NULL THEN
        RAISE EXCEPTION 'Dependencia faltante (R-01): la extensión pgcrypto no está instalada.'
            USING ERRCODE = '55000';
    END IF;

    IF v_pgcrypto_schema NOT IN ('public', 'extensions') THEN
        RAISE EXCEPTION 'Incompatibilidad R-01: pgcrypto reside en esquema "%", fuera de (public, extensions).', v_pgcrypto_schema
            USING ERRCODE = '55000';
    END IF;

    IF NOT has_schema_privilege(current_user, v_pgcrypto_schema, 'USAGE')
       OR NOT has_function_privilege(current_user, format('%I.digest(text, text)', v_pgcrypto_schema), 'EXECUTE') THEN
        RAISE EXCEPTION 'Privilegios insuficientes (R-01): el rol ejecutor "%" requiere USAGE en esquema "%" y EXECUTE en digest(text, text).', current_user, v_pgcrypto_schema
            USING ERRCODE = '55000';
    END IF;
END
$$;

-- ------------------------------------------------------------------------------
-- 1. FUNCIÓN AUXILIAR DE ROL CONFIABLE (EVITA RECURSIÓN EN POLÍTICAS RLS)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT p.role
    FROM public.profiles p
    WHERE p.id = auth.uid()
    LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. BLOQUEANTE P0-1, P0-2, H-05 & H-08: HARDENING DE public.profiles Y SIGNUP
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Limpieza dinámica de TODA política previa en public.profiles
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'profiles'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
    END LOOP;
END
$$;

-- Denegar completamente acceso anónimo y acotar permisos por COLUMNA (H-08)
-- De esta forma, si en el futuro se agregan columnas sensibles (email, teléfono, RUT),
-- PostgreSQL las bloqueará por defecto para authenticated sin afectar Sidebar/Dashboard.
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.profiles FROM PUBLIC, authenticated;
GRANT SELECT (id, full_name, role, avatar_url, created_at) ON public.profiles TO authenticated;
GRANT INSERT (id, full_name, role, avatar_url) ON public.profiles TO authenticated;
GRANT UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

-- SELECT: El usuario autenticado solo puede leer:
--   (a) su propio perfil,
--   (b) perfiles de productores que tienen cosechas publicadas en el catálogo,
--   (c) la contraparte de una conversación activa en public.chats,
--   (d) compradores con orden de compra activa únicamente si el consultante es productor.
CREATE POLICY "profiles_select_authenticated_scoped"
    ON public.profiles
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() = id
        OR (
            role = 'productor'
            AND EXISTS (
                SELECT 1
                FROM public.products pr
                WHERE pr.producer_id = profiles.id
            )
        )
        OR EXISTS (
            SELECT 1
            FROM public.chats c
            WHERE (c.client_id = auth.uid() AND c.producer_id = profiles.id)
               OR (c.producer_id = auth.uid() AND c.client_id = profiles.id)
        )
        OR (
            public.current_user_role() = 'productor'
            AND role = 'cliente'
            AND EXISTS (
                SELECT 1
                FROM public.purchase_orders po
                WHERE po.client_id = profiles.id
            )
        )
    );

-- INSERT: Solo creación del propio perfil y restringido estrictamente a roles no privilegiados
CREATE POLICY "profiles_insert_own_non_admin"
    ON public.profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = id
        AND role IN ('cliente', 'productor')
    );

-- UPDATE: Solo propio perfil y sin permitir cambio de columna role
CREATE POLICY "profiles_update_own_without_role_change"
    ON public.profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND role = public.current_user_role()
    );

-- Trigger de defensa en profundidad: bloquea mutación de profiles.role fuera de service_role
CREATE OR REPLACE FUNCTION public.prevent_profile_role_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
           AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
            RAISE EXCEPTION 'No autorizado: la columna profiles.role es inmutable desde el cliente.'
                USING ERRCODE = '42501';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_profile_role_mutation() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_mutation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_mutation
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_profile_role_mutation();

-- H-05 / R-02: Función en `public` para crear el perfil tras signUp().
-- La vinculación del trigger `AFTER INSERT ON auth.users` se encuentra separada
-- en `supabase/privileged/01_auth_user_profile_trigger.sql` (o vía Auth Hook), ya
-- que `auth.users` pertenece a `supabase_auth_admin` y `supabase db push` puede
-- fallar con `42501` si intenta crear triggers directamente en esquema `auth`.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_raw_name TEXT;
    v_safe_name TEXT;
    v_requested_role TEXT;
    v_safe_role TEXT;
BEGIN
    v_raw_name := TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
    IF v_raw_name = '' THEN
        v_raw_name := COALESCE(NULLIF(TRIM(split_part(COALESCE(NEW.email, ''), '@', 1)), ''), 'Usuario');
    END IF;
    v_safe_name := LEFT(v_raw_name, 120);

    v_requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'cliente');
    v_safe_role := CASE
        WHEN v_requested_role = 'productor' THEN 'productor'
        ELSE 'cliente'
    END;

    INSERT INTO public.profiles (id, full_name, role)
    VALUES (NEW.id, v_safe_name, v_safe_role)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user_profile() FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_auth_admin') THEN
        GRANT EXECUTE ON FUNCTION public.handle_new_auth_user_profile() TO supabase_auth_admin;
    END IF;
END
$$;

-- ------------------------------------------------------------------------------
-- 3. BLOQUEANTE P0-1: HARDENING DE public.purchase_orders
-- ------------------------------------------------------------------------------
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'purchase_orders'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.purchase_orders', pol.policyname);
    END LOOP;
END
$$;

REVOKE ALL ON public.purchase_orders FROM anon;
REVOKE ALL ON public.purchase_orders FROM PUBLIC, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchase_orders TO authenticated;
GRANT ALL ON public.purchase_orders TO service_role;

CREATE POLICY "purchase_orders_select_owner_or_producer"
    ON public.purchase_orders
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() = client_id
        OR public.current_user_role() = 'productor'
    );

CREATE POLICY "purchase_orders_insert_buyer_only"
    ON public.purchase_orders
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = client_id
        AND public.current_user_role() = 'cliente'
    );

CREATE POLICY "purchase_orders_update_owner_only"
    ON public.purchase_orders
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = client_id)
    WITH CHECK (auth.uid() = client_id);

CREATE POLICY "purchase_orders_delete_owner_only"
    ON public.purchase_orders
    FOR DELETE
    TO authenticated
    USING (auth.uid() = client_id);

CREATE OR REPLACE FUNCTION public.enforce_purchase_order_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NOT NULL THEN
        NEW.client_id := auth.uid();
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_purchase_order_owner() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_enforce_purchase_order_owner ON public.purchase_orders;
CREATE TRIGGER trg_enforce_purchase_order_owner
    BEFORE INSERT ON public.purchase_orders
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_purchase_order_owner();

-- ------------------------------------------------------------------------------
-- 4. REMEDIACIÓN H-08: HARDENING RLS DE products, chats, messages Y official_market_prices
-- ------------------------------------------------------------------------------
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_market_prices ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('products', 'chats', 'messages', 'official_market_prices')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;
END
$$;

-- A. public.products: lectura pública (catálogo `/` y radar), escritura estricta al productor dueño
REVOKE ALL ON public.products FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;

CREATE POLICY "products_select_public"
    ON public.products
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "products_insert_producer_only"
    ON public.products
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = producer_id
        AND public.current_user_role() = 'productor'
    );

CREATE POLICY "products_update_owner_only"
    ON public.products
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = producer_id)
    WITH CHECK (
        auth.uid() = producer_id
        AND public.current_user_role() = 'productor'
    );

CREATE POLICY "products_delete_owner_only"
    ON public.products
    FOR DELETE
    TO authenticated
    USING (auth.uid() = producer_id);

CREATE OR REPLACE FUNCTION public.enforce_product_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF auth.uid() IS NOT NULL THEN
            NEW.producer_id := auth.uid();
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.producer_id IS DISTINCT FROM OLD.producer_id THEN
            IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
               AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
                RAISE EXCEPTION 'No autorizado: producer_id es inmutable.'
                    USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_product_owner() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_enforce_product_owner ON public.products;
CREATE TRIGGER trg_enforce_product_owner
    BEFORE INSERT OR UPDATE ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_product_owner();

-- B. public.chats: participantes bilaterales únicamente; sin UPDATE/DELETE cliente
-- Consumidores verificados: comprador contacta vía ChatWidget/dashboard (`client_id = auth.uid()`),
-- o productor inicia match desde purchase_order (`producer_id = auth.uid()` y `role = 'productor'`).
REVOKE ALL ON public.chats FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.chats TO authenticated;
GRANT ALL ON public.chats TO service_role;

CREATE POLICY "chats_select_participants_only"
    ON public.chats
    FOR SELECT
    TO authenticated
    USING (auth.uid() = client_id OR auth.uid() = producer_id);

CREATE POLICY "chats_insert_participant_validated"
    ON public.chats
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() IS NOT NULL
        AND client_id IS NOT NULL
        AND producer_id IS NOT NULL
        AND client_id <> producer_id
        AND (
            auth.uid() = client_id
            OR (auth.uid() = producer_id AND public.current_user_role() = 'productor')
        )
        AND (
            product_id IS NULL
            OR EXISTS (
                SELECT 1
                FROM public.products p
                WHERE p.id = chats.product_id
                  AND p.producer_id = chats.producer_id
            )
        )
    );

-- C. public.messages: lectura/envío estricto a participantes de la sala
REVOKE ALL ON public.messages FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;

CREATE POLICY "messages_select_chat_participants"
    ON public.messages
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.chats c
            WHERE c.id = messages.chat_id
              AND (c.client_id = auth.uid() OR c.producer_id = auth.uid())
        )
    );

CREATE POLICY "messages_insert_chat_participants"
    ON public.messages
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = sender_id
        AND LENGTH(TRIM(content)) BETWEEN 1 AND 2000
        AND EXISTS (
            SELECT 1
            FROM public.chats c
            WHERE c.id = messages.chat_id
              AND (c.client_id = auth.uid() OR c.producer_id = auth.uid())
        )
    );

CREATE OR REPLACE FUNCTION public.enforce_message_sender()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NOT NULL THEN
        NEW.sender_id := auth.uid();
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_message_sender() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_enforce_message_sender ON public.messages;
CREATE TRIGGER trg_enforce_message_sender
    BEFORE INSERT ON public.messages
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_message_sender();

-- D. public.official_market_prices: lectura pública ODEPA, escritura exclusiva service_role
REVOKE ALL ON public.official_market_prices FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.official_market_prices TO anon, authenticated;
GRANT ALL ON public.official_market_prices TO service_role;

CREATE POLICY "official_market_prices_select_public"
    ON public.official_market_prices
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- ------------------------------------------------------------------------------
-- 5. BLOQUEANTE P0-4 & H-10: ESCROW, PRIVACIDAD Y ORDEN DETERMINÍSTICO DE TRIGGERS
-- ------------------------------------------------------------------------------
ALTER TABLE public.escrow_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_prices_anonymized ENABLE ROW LEVEL SECURITY;

-- Reconciliar claves foráneas de escrow_transactions para compatibilidad con delete_own_account
ALTER TABLE public.escrow_transactions
    ALTER COLUMN buyer_id DROP NOT NULL,
    ALTER COLUMN producer_id DROP NOT NULL;

ALTER TABLE public.escrow_transactions
    DROP CONSTRAINT IF EXISTS escrow_transactions_buyer_id_fkey,
    DROP CONSTRAINT IF EXISTS escrow_transactions_producer_id_fkey;

ALTER TABLE public.escrow_transactions
    ADD CONSTRAINT escrow_transactions_buyer_id_fkey
        FOREIGN KEY (buyer_id) REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD CONSTRAINT escrow_transactions_producer_id_fkey
        FOREIGN KEY (producer_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- Reconciliar CHECK de estados válidos
ALTER TABLE public.escrow_transactions
    DROP CONSTRAINT IF EXISTS escrow_transactions_status_check;
ALTER TABLE public.escrow_transactions
    ADD CONSTRAINT escrow_transactions_status_check CHECK (status IN (
        'pending', 'funds_held', 'in_transit', 'delivered', 'completed', 'cancelled', 'disputed'
    ));

-- Eliminar TODA política previa en market_prices_anonymized y escrow_transactions
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('market_prices_anonymized', 'escrow_transactions')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;
END
$$;

-- A. Privacidad absoluta en market_prices_anonymized (solo lectura vía RPC agregada k>=3)
REVOKE ALL ON public.market_prices_anonymized FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.market_prices_anonymized TO service_role;

CREATE POLICY "market_prices_anonymized_deny_direct_select"
    ON public.market_prices_anonymized
    FOR SELECT
    TO anon, authenticated
    USING (false);

-- B. Políticas estrictas en escrow_transactions (sin UPDATE ni DELETE directo de usuarios)
REVOKE ALL ON public.escrow_transactions FROM PUBLIC, anon;
REVOKE UPDATE, DELETE ON public.escrow_transactions FROM authenticated;
GRANT SELECT, INSERT ON public.escrow_transactions TO authenticated;
GRANT ALL ON public.escrow_transactions TO service_role;

CREATE POLICY "escrow_select_participants_only"
    ON public.escrow_transactions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = buyer_id OR auth.uid() = producer_id);

CREATE POLICY "escrow_insert_buyer_no_self_deal"
    ON public.escrow_transactions
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = buyer_id
        AND buyer_id IS NOT NULL
        AND producer_id IS NOT NULL
        AND buyer_id <> producer_id
        AND status = 'pending'
        AND disassociated_at IS NULL
        AND completed_at IS NULL
    );

-- C. Máquina de estados estricta + inmutabilidad económica
CREATE OR REPLACE FUNCTION public.enforce_escrow_state_machine()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_is_service BOOLEAN := (
        COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
        OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    );
BEGIN
    IF NOT v_is_service AND (
        NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
        OR NEW.producer_id IS DISTINCT FROM OLD.producer_id
        OR NEW.product_id IS DISTINCT FROM OLD.product_id
        OR NEW.crop_type IS DISTINCT FROM OLD.crop_type
        OR NEW.quantity_units IS DISTINCT FROM OLD.quantity_units
        OR NEW.price_per_unit IS DISTINCT FROM OLD.price_per_unit
    ) THEN
        RAISE EXCEPTION 'Los términos económicos y partes del acuerdo Escrow son inmutables.'
            USING ERRCODE = '42501';
    END IF;

    IF NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;

    -- Estados terminales inmutables
    IF OLD.status IN ('completed', 'cancelled') THEN
        RAISE EXCEPTION 'Transición inválida: el estado % es terminal e inmutable.', OLD.status
            USING ERRCODE = '22023';
    END IF;

    -- Matriz de transiciones válidas
    IF NOT (
        (OLD.status = 'pending'    AND NEW.status IN ('funds_held', 'cancelled')) OR
        (OLD.status = 'funds_held' AND NEW.status IN ('in_transit', 'delivered', 'disputed', 'cancelled')) OR
        (OLD.status = 'in_transit' AND NEW.status IN ('delivered', 'disputed')) OR
        (OLD.status = 'delivered'  AND NEW.status IN ('completed', 'disputed')) OR
        (OLD.status = 'disputed'   AND NEW.status IN ('completed', 'cancelled'))
    ) THEN
        RAISE EXCEPTION 'Transición de estado Escrow no permitida: % -> %.', OLD.status, NEW.status
            USING ERRCODE = '22023';
    END IF;

    NEW.updated_at := timezone('utc'::text, now());
    IF NEW.status = 'completed' THEN
        NEW.completed_at := COALESCE(NEW.completed_at, timezone('utc'::text, now()));
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_escrow_state_machine() FROM PUBLIC;

-- H-10: Reforzar disassociate_escrow_to_market_price con respaldo no nulo si una cuenta
-- participante fue eliminada previamente (ON DELETE SET NULL), evitando colapsar
-- usuarios distintos en `__unhashed_producer__` o producir NULL en digest().
CREATE OR REPLACE FUNCTION public.disassociate_escrow_to_market_price()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
    v_volume_bracket TEXT;
    v_monthly_salt TEXT;
    v_producer_hash VARCHAR(64);
    v_buyer_hash VARCHAR(64);
BEGIN
    IF (NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') AND NEW.disassociated_at IS NULL) THEN
        IF (NEW.consent_anonymized_stats IS TRUE) THEN
            v_monthly_salt := to_char(CURRENT_DATE, 'YYYY-MM') || '_AGROMATCH_PRIVACY_SALT';
            v_producer_hash := encode(
                digest(COALESCE(NEW.producer_id::text, 'deleted_producer_' || NEW.id::text) || v_monthly_salt, 'sha256'),
                'hex'
            );
            v_buyer_hash := encode(
                digest(COALESCE(NEW.buyer_id::text, 'deleted_buyer_' || NEW.id::text) || v_monthly_salt, 'sha256'),
                'hex'
            );

            IF NEW.quantity_units < 500 THEN
                v_volume_bracket := 'Menor (<500)';
            ELSIF NEW.quantity_units <= 2000 THEN
                v_volume_bracket := 'Medio (500-2000)';
            ELSE
                v_volume_bracket := 'Mayor (>2000)';
            END IF;

            INSERT INTO public.market_prices_anonymized (
                crop_type,
                quality_grade,
                price_per_unit,
                volume_bracket,
                unit,
                commune,
                region,
                producer_pseudo_hash,
                buyer_pseudo_hash,
                transaction_date,
                created_at
            ) VALUES (
                TRIM(INITCAP(NEW.crop_type)),
                COALESCE(NULLIF(TRIM(NEW.quality_grade), ''), 'Primera'),
                NEW.price_per_unit,
                v_volume_bracket,
                COALESCE(NULLIF(TRIM(NEW.unit), ''), '$/kg'),
                COALESCE(NULLIF(TRIM(NEW.commune), ''), 'Chillán'),
                COALESCE(NULLIF(TRIM(NEW.region), ''), 'Ñuble'),
                v_producer_hash,
                v_buyer_hash,
                CURRENT_DATE,
                timezone('utc'::text, now())
            );

            NEW.disassociated_at := timezone('utc'::text, now());
            NEW.completed_at := COALESCE(NEW.completed_at, timezone('utc'::text, now()));
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.disassociate_escrow_to_market_price() FROM PUBLIC;

-- H-10: Orden alfabético determinístico:
--   1. trg_10_enforce_escrow_state_machine valida transición primero
--   2. trg_20_disassociate_escrow_market_price disocia únicamente tras validación exitosa
DROP TRIGGER IF EXISTS trg_enforce_escrow_state_machine ON public.escrow_transactions;
DROP TRIGGER IF EXISTS trg_disassociate_escrow_market_price ON public.escrow_transactions;
DROP TRIGGER IF EXISTS trg_10_enforce_escrow_state_machine ON public.escrow_transactions;
DROP TRIGGER IF EXISTS trg_20_disassociate_escrow_market_price ON public.escrow_transactions;

CREATE TRIGGER trg_10_enforce_escrow_state_machine
    BEFORE UPDATE ON public.escrow_transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_escrow_state_machine();

CREATE TRIGGER trg_20_disassociate_escrow_market_price
    BEFORE UPDATE OF status ON public.escrow_transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.disassociate_escrow_to_market_price();

-- D. RPC controlada para transiciones legítimas según actor
CREATE OR REPLACE FUNCTION public.transition_escrow_status(
    p_escrow_id UUID,
    p_next_status TEXT
)
RETURNS public.escrow_transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_row public.escrow_transactions;
    v_uid UUID := auth.uid();
    v_is_service BOOLEAN := (
        COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
        OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    );
BEGIN
    SELECT * INTO v_row
    FROM public.escrow_transactions
    WHERE id = p_escrow_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Acuerdo no encontrado.' USING ERRCODE = 'P0002';
    END IF;

    IF NOT v_is_service THEN
        IF v_uid IS NULL OR (v_uid <> v_row.buyer_id AND v_uid <> v_row.producer_id) THEN
            RAISE EXCEPTION 'No autorizado para modificar este acuerdo.' USING ERRCODE = '42501';
        END IF;

        IF p_next_status = 'funds_held' THEN
            RAISE EXCEPTION 'Solo el servidor/PSP autorizado puede confirmar fondos retenidos.' USING ERRCODE = '42501';
        END IF;

        IF p_next_status = 'cancelled' AND NOT (v_row.status = 'pending' AND v_uid = v_row.buyer_id) THEN
            RAISE EXCEPTION 'Solo el comprador puede cancelar un acuerdo en estado pending.' USING ERRCODE = '42501';
        END IF;

        IF p_next_status IN ('in_transit', 'delivered') AND v_uid <> v_row.producer_id THEN
            RAISE EXCEPTION 'Solo el productor puede reportar despacho o entrega.' USING ERRCODE = '42501';
        END IF;

        IF p_next_status = 'completed' AND NOT (v_row.status = 'delivered' AND v_uid = v_row.buyer_id) THEN
            RAISE EXCEPTION 'Solo el comprador puede confirmar entrega conforme para completar.' USING ERRCODE = '42501';
        END IF;
    END IF;

    UPDATE public.escrow_transactions
    SET status = p_next_status
    WHERE id = p_escrow_id
    RETURNING * INTO v_row;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.transition_escrow_status(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_escrow_status(UUID, TEXT) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 6. BLOQUEANTE P0-3: ENDURECIMIENTO DE FUNCIÓN ADMINISTRATIVA EN BD
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_user_as_admin(target_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_is_service BOOLEAN := (
        COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
        OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    );
BEGIN
    IF NOT v_is_service THEN
        IF auth.uid() IS NULL OR public.current_user_role() <> 'admin' THEN
            RAISE EXCEPTION 'No autorizado: se requiere rol administrador verificado.'
                USING ERRCODE = '42501';
        END IF;
        IF auth.uid() = target_user_id THEN
            RAISE EXCEPTION 'Un administrador no puede eliminarse a sí mismo mediante esta función.'
                USING ERRCODE = '22023';
        END IF;
    END IF;

    DELETE FROM auth.users WHERE id = target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_user_as_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_user_as_admin(UUID) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 7. R-02: HARDENING PRIVILEGIADO DE STORAGE (product-images y avatars)
-- ------------------------------------------------------------------------------
-- En Supabase Cloud, `storage.buckets` y `storage.objects` pertenecen al rol interno
-- `supabase_storage_admin`, no al rol `postgres` empleado por `supabase db push`.
-- Para impedir fallos transaccionales por ownership (`42501: must be owner of table objects`)
-- que reviertan las protecciones P0 en `public.*`, el aprovisionamiento de límites
-- (5 MB, MIME image/jpeg|png|webp) y políticas RLS (`PERMISSIVE` + `AS RESTRICTIVE`)
-- sobre `storage.objects` se mantiene desacoplado en:
--   `supabase/privileged/02_storage_buckets_and_policies.sql`
-- (ejecutable vía Supabase Dashboard > SQL Editor o replicable desde Storage UI).
-- ------------------------------------------------------------------------------

COMMIT;

-- ==============================================================================
-- CLASIFICACIÓN DE REVERSIÓN (H-03): MIGRACIÓN FORWARD-ONLY (NO AUTO-REVERSIBLE)
-- ==============================================================================
-- JUSTIFICACIÓN TÉCNICA:
--   Esta migración reemplaza políticas RLS preexistentes no versionadas en Git
--   (definidas originalmente en Supabase Studio sobre `profiles`, `purchase_orders`,
--   `products`, `chats`, `messages` y `official_market_prices`)
--   y revoca privilegios de tabla/columna previos. Un script genérico de `DROP POLICY`
--   sin reconstruir exactamente las reglas anteriores dejaría la base en estado
--   `deny-all` (caída total del servicio), y reconstruir permisos por suposición es
--   inseguro. Por ello, ESTA MIGRACIÓN ES STRICTLY FORWARD-ONLY.
--
-- PROCEDIMIENTO DE RECUPERACIÓN SEGURO PREVIO AL DESPLIEGUE:
--   1. Antes de aplicar en Staging/Producción, ejecutar en modo solo lectura un
--      snapshot DDL y de permisos:
--        SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
--        FROM pg_policies WHERE schemaname IN ('public', 'storage') ORDER BY 1, 2, 3;
--        SELECT grantee, table_schema, table_name, privilege_type
--        FROM information_schema.role_table_grants
--        WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated');
--        SELECT pg_get_functiondef(p.oid)
--        FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
--        WHERE n.nspname = 'public' AND p.proname IN ('delete_own_account', 'delete_user_as_admin');
--   2. Respaldar mediante Supabase PITR (Point-in-Time Recovery) o `pg_dump`.
--   3. Ante cualquier falla operacional tras el despliegue:
--      - Si requiere volver exactamente al estado anterior: restaurar desde PITR o
--        reaplicar las definiciones capturadas en el snapshot del paso 1.
--      - Si el incidente afecta una única regla de negocio (ej. una política SELECT):
--        desplegar una nueva migración correctiva (`forward-fix`) que ajuste solo
--        esa política sin reabrir acceso anónimo ni mutación de roles.
-- ==============================================================================
