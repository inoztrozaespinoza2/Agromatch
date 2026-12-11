-- ==============================================================================
-- AGROMATCH — MIGRACIÓN FUNDACIONAL IDEMPOTENTE DEL NÚCLEO OPERATIVO (H-01)
-- Fecha lógica de línea base: 2026-08-27 (Respaldo estable del marketplace)
-- Agregada en Fase 1.2: 2026-11-23 (Remediación H-01)
-- ==============================================================================
-- PROPÓSITO Y REGLA DE NO SOBRESCRITURA:
--   Hasta el commit 5491765, las 6 tablas base y los 2 buckets fueron creados
--   directamente en Supabase sin migración SQL versionada, lo que impedía
--   ejecutar `supabase db reset` o levantar una base limpia en CI/Staging.
--
--   Esta migración reconstruye EXCLUSIVAMENTE las tablas, columnas, claves
--   foráneas y restricciones verificadas en el código fuente (`src/`) y en el
--   diccionario de datos del proyecto (`docs/INFORME_PROYECTO_DE_TITULO_AGROMATCH.md`):
--   - Usa `CREATE TABLE IF NOT EXISTS` (NO duplica tablas ni sobrescribe
--     esquemas ni datos preexistentes en Supabase remoto).
--   - Usa `ON CONFLICT (id) DO NOTHING` para `storage.buckets` si existe el
--     esquema `storage`.
--   - Crea `delete_own_account()` únicamente si no existe en `pg_proc` para
--     preservar cualquier implementación previa ya desplegada en remoto.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. public.profiles (1:1 con auth.users)
-- Consumidores verificados: admin/page.tsx, profile/page.tsx, login/page.tsx,
-- Sidebar.tsx, dashboard/page.tsx, ChatWidget.tsx, lib/serverAuth.ts.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'cliente' CHECK (role IN ('cliente', 'productor', 'admin')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ------------------------------------------------------------------------------
-- 2. public.products (Lotes de cosecha publicados por productores)
-- Consumidores verificados: app/page.tsx, dashboard/page.tsx, admin/page.tsx,
-- api/admin/products/[id]/route.ts, ChatWidget.tsx.
-- PostgREST FK joins verificados: products -> profiles(full_name) y
-- producer:profiles!producer_id(full_name, avatar_url).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    producer_id UUID NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price_per_kg NUMERIC NOT NULL CHECK (price_per_kg > 0),
    stock_kg NUMERIC NOT NULL DEFAULT 0 CHECK (stock_kg >= 0),
    image_url TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT products_producer_id_fkey
        FOREIGN KEY (producer_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_products_producer_id ON public.products(producer_id);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);

-- ------------------------------------------------------------------------------
-- 3. public.purchase_orders (Órdenes de demanda de compradores)
-- Consumidores verificados: dashboard/page.tsx.
-- PostgREST FK join verificado: client:profiles!client_id(full_name, avatar_url).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL,
    product_name TEXT NOT NULL,
    desired_kg NUMERIC NOT NULL CHECK (desired_kg > 0),
    max_price_per_kg NUMERIC NOT NULL CHECK (max_price_per_kg > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT purchase_orders_client_id_fkey
        FOREIGN KEY (client_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_purchase_orders_client_id ON public.purchase_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_created_at ON public.purchase_orders(created_at DESC);

-- ------------------------------------------------------------------------------
-- 4. public.chats (Salas bilaterales comprador-productor; product_id opcional)
-- Consumidores verificados: dashboard/page.tsx (product_id opcional desde Match)
-- y ChatWidget.tsx (chat directo desde producto).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID,
    producer_id UUID NOT NULL,
    client_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT chats_product_id_fkey
        FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL,
    CONSTRAINT chats_producer_id_fkey
        FOREIGN KEY (producer_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT chats_client_id_fkey
        FOREIGN KEY (client_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_chats_producer_id ON public.chats(producer_id);
CREATE INDEX IF NOT EXISTS idx_chats_client_id ON public.chats(client_id);

-- ------------------------------------------------------------------------------
-- 5. public.messages (Mensajes dentro de una sala de chat)
-- Consumidores verificados: ChatWidget.tsx y dashboard/page.tsx.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id UUID NOT NULL,
    sender_id UUID NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT messages_chat_id_fkey
        FOREIGN KEY (chat_id) REFERENCES public.chats(id) ON DELETE CASCADE,
    CONSTRAINT messages_sender_id_fkey
        FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_messages_chat_created ON public.messages(chat_id, created_at ASC);

-- ------------------------------------------------------------------------------
-- 6. public.official_market_prices (Referencia secundaria ODEPA)
-- Consumidores verificados: MarketPanel.tsx (SELECT), api/sync-market/route.ts
-- (upsert onConflict: 'source, product_name, variety, quality, market, record_date').
-- Nota: No se declara `retrieved_at` porque no es consumida en `src/` ni está
-- confirmada su presencia efectiva en remoto.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.official_market_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source TEXT NOT NULL DEFAULT 'ODEPA',
    source_dataset TEXT NOT NULL DEFAULT 'mayoristas_frutas_hortalizas',
    product_name TEXT NOT NULL,
    variety TEXT,
    quality TEXT,
    market TEXT NOT NULL,
    region TEXT NOT NULL,
    min_price NUMERIC NOT NULL CHECK (min_price >= 0),
    max_price NUMERIC NOT NULL CHECK (max_price >= 0),
    avg_price NUMERIC NOT NULL CHECK (avg_price >= 0),
    unit TEXT NOT NULL DEFAULT '$/kg',
    record_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_official_market_prices_key
        UNIQUE (source, product_name, variety, quality, market, record_date)
);

CREATE INDEX IF NOT EXISTS idx_official_market_prices_date
    ON public.official_market_prices(record_date ASC);

-- ------------------------------------------------------------------------------
-- 7. Buckets de Storage requeridos (sin sobrescribir configuración ni fallar por privilegios/RLS)
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    IF to_regclass('storage.buckets') IS NOT NULL
       AND has_table_privilege(current_user, 'storage.buckets', 'INSERT') THEN
        BEGIN
            INSERT INTO storage.buckets (id, name, public)
            VALUES
                ('product-images', 'product-images', true),
                ('avatars', 'avatars', true)
            ON CONFLICT (id) DO NOTHING;
        EXCEPTION
            WHEN insufficient_privilege THEN
                RAISE NOTICE 'Rol % sin privilegios RLS/INSERT efectivos en storage.buckets (%). Aprovisionar desde Dashboard o supabase/privileged/02_storage_buckets_and_policies.sql.', current_user, SQLERRM;
        END;
    ELSIF to_regclass('storage.buckets') IS NOT NULL THEN
        RAISE NOTICE 'Rol % sin privilegio INSERT en storage.buckets; aprovisionar buckets desde Dashboard o script privilegiado.', current_user;
    END IF;
END
$$;

-- ------------------------------------------------------------------------------
-- 8. Función RPC delete_own_account() únicamente si aún no existe en remoto
-- Evita sobrescribir implementaciones remotas preexistentes.
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname = 'delete_own_account'
    ) THEN
        EXECUTE $fn$
            CREATE FUNCTION public.delete_own_account()
            RETURNS VOID
            LANGUAGE plpgsql
            SECURITY DEFINER
            SET search_path = public, auth, pg_temp
            AS $body$
            BEGIN
                IF auth.uid() IS NULL THEN
                    RAISE EXCEPTION 'No autenticado.' USING ERRCODE = '42501';
                END IF;
                DELETE FROM auth.users WHERE id = auth.uid();
            END;
            $body$;
        $fn$;

        REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
        GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated, service_role;
    END IF;
END
$$;

-- ------------------------------------------------------------------------------
-- 9. Publicación Realtime idempotente para public.messages (R-03)
-- ChatWidget.tsx se suscribe a `postgres_changes` (`INSERT` en `public.messages`).
-- Solo agrega `public.messages` si `supabase_realtime` existe y la tabla aún no
-- forma parte de la publicación, sin alterar otras tablas ni su ownership.
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_publication
        WHERE pubname = 'supabase_realtime'
    ) AND NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'messages'
    ) THEN
        BEGIN
            EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.messages';
        EXCEPTION
            WHEN insufficient_privilege THEN
                RAISE NOTICE 'Privilegios insuficientes para alterar publicación supabase_realtime (%). Activar Realtime para public.messages desde Supabase Dashboard > Database > Publications.', SQLERRM;
        END;
    END IF;
END
$$;

COMMIT;

-- ==============================================================================
-- NOTA DE REVERSIÓN (H-03):
--   Migración fundacional idempotente (CREATE TABLE IF NOT EXISTS).
--   No debe revertirse con DROP TABLE automático en entornos con datos activos.
-- ==============================================================================
