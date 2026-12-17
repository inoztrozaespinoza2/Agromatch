-- ==============================================================================
-- AGROMATCH — SCRIPT CONSOLIDADO PARA PEGAR EN SUPABASE DASHBOARD > SQL EDITOR
-- Ejecuta en orden las 4 migraciones pendientes (idempotente sobre public.*).
-- ==============================================================================

-- >>> INICIO: supabase/migrations/20261022000000_market_prices_anonymized_and_escrow.sql <<<
-- ==============================================================================
-- AGROMATCH: Panel de Precios Autogenerado & Disociación Irreversible Escrow
-- Cumplimiento Normativo: Ley N.° 21.719 (Protección de Datos Personales de Chile)
-- Vigencia General: 1 de diciembre de 2026
-- ==============================================================================
--
-- Fundamento Jurídico:
-- Conforme al marco de la Ley N.° 21.719 (que sustituye la Ley N.° 19.628 y crea la
-- Agencia de Protección de Datos Personales - APDP), la "disociación irreversible" o
-- "anonimización" es el procedimiento técnico que impide de forma definitiva vincular
-- la información a una persona determinada o determinable sin medios desproporcionados.
--
-- Al no existir claves foráneas (FK), ni IDs de usuario (buyer_id, producer_id), ni
-- ID de transacción (transaction_id), ni coordenadas geográficas exactas en la tabla
-- 'market_prices_anonymized', el dato deja de ser personal y pasa a ser un dato estadístico
-- de libre tratamiento para fines de transparencia de mercado y bien público regional.
-- ==============================================================================

-- 1. Tabla transaccional de Escrow (Custodia de pago y términos acordados)
CREATE TABLE IF NOT EXISTS public.escrow_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    buyer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    producer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    crop_type TEXT NOT NULL,
    quality_grade TEXT NOT NULL DEFAULT 'Primera',
    unit TEXT NOT NULL DEFAULT '$/kg',
    quantity_units NUMERIC(12, 2) NOT NULL CHECK (quantity_units > 0),
    price_per_unit NUMERIC(12, 2) NOT NULL CHECK (price_per_unit > 0),
    total_amount NUMERIC(14, 2) GENERATED ALWAYS AS (quantity_units * price_per_unit) STORED,
    region TEXT NOT NULL DEFAULT 'Ñuble',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending',         -- Trato acordado, esperando depósito en escrow
        'funds_held',      -- Pago verificado y retenido en escrow
        'delivered',       -- Cosecha entregada por el productor
        'completed',       -- Pago liberado satisfactoriamente
        'cancelled',       -- Cancelado antes del pago
        'disputed'         -- En proceso de mediación
    )),
    consent_anonymized_stats BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- Índices de consulta operativa para el Escrow
CREATE INDEX IF NOT EXISTS idx_escrow_buyer_id ON public.escrow_transactions(buyer_id);
CREATE INDEX IF NOT EXISTS idx_escrow_producer_id ON public.escrow_transactions(producer_id);
CREATE INDEX IF NOT EXISTS idx_escrow_status ON public.escrow_transactions(status);

-- 2. Tabla de Precios Anonimizados (Pizarra Estadística AgroMatch)
-- ESTRICTAMENTE PROHIBIDO incluir: user_id, buyer_id, producer_id, transaction_id o coordenadas GPS.
CREATE TABLE IF NOT EXISTS public.market_prices_anonymized (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crop_type TEXT NOT NULL,
    quality_grade TEXT NOT NULL DEFAULT 'Primera',
    price_per_unit NUMERIC(12, 2) NOT NULL CHECK (price_per_unit > 0),
    unit TEXT NOT NULL DEFAULT '$/kg',
    region TEXT NOT NULL DEFAULT 'Ñuble',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para optimizar agregaciones estadísticas (AVG, MIN, MAX) por cultivo y fecha
CREATE INDEX IF NOT EXISTS idx_anonymized_crop_created 
ON public.market_prices_anonymized(crop_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_anonymized_region 
ON public.market_prices_anonymized(region, crop_type);

-- 3. Función PL/pgSQL de Disociación Irreversible
-- Se ejecuta con SECURITY DEFINER para que únicamente la lógica de base de datos
-- pueda poblar la tabla pública sin exponer privilegios de inserción a clientes.
CREATE OR REPLACE FUNCTION public.disassociate_escrow_to_market_price()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- Condición estricta: Solo cuando el estado transiciona a 'completed' (pago liberado)
    -- y el usuario otorgó consentimiento explícito bajo la Ley 21.719
    IF (NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed')) THEN
        IF (NEW.consent_anonymized_stats IS TRUE) THEN
            INSERT INTO public.market_prices_anonymized (
                crop_type,
                quality_grade,
                price_per_unit,
                unit,
                region,
                created_at
            ) VALUES (
                TRIM(INITCAP(NEW.crop_type)),
                COALESCE(NULLIF(TRIM(NEW.quality_grade), ''), 'Primera'),
                NEW.price_per_unit,
                COALESCE(NULLIF(TRIM(NEW.unit), ''), '$/kg'),
                'Ñuble',
                timezone('utc'::text, now())
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

-- 4. Database Trigger de Disociación
DROP TRIGGER IF EXISTS trg_disassociate_escrow_market_price ON public.escrow_transactions;
CREATE TRIGGER trg_disassociate_escrow_market_price
    AFTER UPDATE OF status ON public.escrow_transactions
    FOR EACH ROW
    WHEN (NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed')
    EXECUTE FUNCTION public.disassociate_escrow_to_market_price();

-- 5. Políticas de Seguridad RLS (Row Level Security)

-- A. RLS para escrow_transactions
ALTER TABLE public.escrow_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Los participantes pueden ver sus propias transacciones escrow"
ON public.escrow_transactions
FOR SELECT
TO authenticated
USING (auth.uid() = buyer_id OR auth.uid() = producer_id);

CREATE POLICY "Los usuarios autenticados pueden crear solicitudes escrow como comprador"
ON public.escrow_transactions
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Los participantes pueden actualizar el estado de su escrow"
ON public.escrow_transactions
FOR UPDATE
TO authenticated
USING (auth.uid() = buyer_id OR auth.uid() = producer_id)
WITH CHECK (auth.uid() = buyer_id OR auth.uid() = producer_id);

-- B. RLS para market_prices_anonymized
ALTER TABLE public.market_prices_anonymized ENABLE ROW LEVEL SECURITY;

-- Lectura pública (anónima y autenticada) para democratizar la transparencia del mercado
CREATE POLICY "Lectura publica de precios anonimizados de mercado"
ON public.market_prices_anonymized
FOR SELECT
TO public
USING (true);

-- Denegación total de escritura manual a clientes: ni usuarios autenticados ni anónimos pueden insertar/modificar
REVOKE INSERT, UPDATE, DELETE ON public.market_prices_anonymized FROM public, anon, authenticated;
GRANT SELECT ON public.market_prices_anonymized TO anon, authenticated;

-- El trigger SECURITY DEFINER y el service_role retienen privilegios de escritura
GRANT ALL ON public.market_prices_anonymized TO service_role;


-- >>> INICIO: supabase/migrations/20261114000001_collaborative_price_board_privacy.sql <<<
-- ==============================================================================
-- AGROMATCH: Pizarra de Precios Colaborativa — Privacidad Estricta (Ley 21.719)
-- Fecha: 2026-11-14
-- Estado: PREPARADA LOCALMENTE (Pendiente de revisión y autorización remota)
-- ==============================================================================
--
-- DECISIONES ARQUITECTÓNICAS Y DE PRIVACIDAD:
-- 1. Unidad estadística = Productor Independiente (no número de transacciones).
--    Múltiples ventas de un mismo productor dentro de un grupo se promedian en
--    una única contribución por productor antes de calcular el promedio comunitario.
-- 2. K-Anonimato Estricto:
--    - Mínimo 3 productores independientes (COUNT(DISTINCT producer_pseudo_hash) >= 3)
--    - Mínimo 2 compradores independientes (COUNT(DISTINCT buyer_pseudo_hash) >= 2)
-- 3. Mitigación de Ataques por Diferencias (Differencing Attacks):
--    - Redondeo de precios agregados al múltiplo de $10 CLP más cercano.
--    - Supresión total de grupos que no cumplan los umbrales mínimos.
-- 4. Cero exposición de registros individuales al cliente:
--    - RLS bloquea SELECT directo en 'market_prices_anonymized' para anon y authenticated.
--    - Acceso exclusivo mediante funciones RPC SECURITY DEFINER con search_path fijo.
-- ==============================================================================

BEGIN;

-- 1. Extensión criptográfica para pseudónimos salados no reversibles (R-01)
-- En Supabase Cloud `pgcrypto` vive en el esquema `extensions`. Si ya existe en
-- cualquier esquema (ej. `public` o `extensions`), NO se mueve ni sobrescribe.
-- En una base limpia sin `pgcrypto`, se instala en `extensions` por paridad con Supabase.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto') THEN
        CREATE SCHEMA IF NOT EXISTS extensions;
        CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
    END IF;
END
$$;

-- 2. Asegurar existencia de tabla transaccional base (no destructivo)
-- Nota de integridad referencial: ON DELETE SET NULL permite ejecutar delete_own_account
-- (Ley N.° 21.719) sin bloqueos FK, mientras las políticas/triggers exigen buyer_id y
-- producer_id NO NULOS y distintos al crear cualquier acuerdo nuevo.
CREATE TABLE IF NOT EXISTS public.escrow_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    buyer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    producer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    crop_type TEXT NOT NULL,
    quality_grade TEXT NOT NULL DEFAULT 'Primera',
    unit TEXT NOT NULL DEFAULT '$/kg',
    quantity_units NUMERIC(12, 2) NOT NULL CHECK (quantity_units > 0),
    price_per_unit NUMERIC(12, 2) NOT NULL CHECK (price_per_unit > 0),
    total_amount NUMERIC(14, 2) GENERATED ALWAYS AS (quantity_units * price_per_unit) STORED,
    commune TEXT NOT NULL DEFAULT 'Chillán',
    region TEXT NOT NULL DEFAULT 'Ñuble',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'funds_held', 'in_transit', 'delivered', 'completed', 'cancelled', 'disputed'
    )),
    consent_anonymized_stats BOOLEAN NOT NULL DEFAULT false,
    disassociated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

ALTER TABLE public.escrow_transactions
    ADD COLUMN IF NOT EXISTS commune TEXT NOT NULL DEFAULT 'Chillán',
    ADD COLUMN IF NOT EXISTS disassociated_at TIMESTAMPTZ;

-- Garantizar que la restricción CHECK de status incluya 'in_transit' incluso si 20261022000000 se aplicó primero
ALTER TABLE public.escrow_transactions
    DROP CONSTRAINT IF EXISTS escrow_transactions_status_check;
ALTER TABLE public.escrow_transactions
    ADD CONSTRAINT escrow_transactions_status_check CHECK (status IN (
        'pending', 'funds_held', 'in_transit', 'delivered', 'completed', 'cancelled', 'disputed'
    ));

CREATE INDEX IF NOT EXISTS idx_escrow_buyer_id ON public.escrow_transactions(buyer_id);
CREATE INDEX IF NOT EXISTS idx_escrow_producer_id ON public.escrow_transactions(producer_id);
CREATE INDEX IF NOT EXISTS idx_escrow_status ON public.escrow_transactions(status);

-- 3. Asegurar tabla de almacén disociado (solo acceso interno de BD)
CREATE TABLE IF NOT EXISTS public.market_prices_anonymized (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crop_type TEXT NOT NULL,
    quality_grade TEXT NOT NULL DEFAULT 'Primera',
    price_per_unit NUMERIC(12, 2) NOT NULL CHECK (price_per_unit > 0),
    volume_bracket TEXT NOT NULL DEFAULT 'No especificado',
    unit TEXT NOT NULL DEFAULT '$/kg',
    commune TEXT NOT NULL DEFAULT 'Chillán',
    region TEXT NOT NULL DEFAULT 'Ñuble',
    producer_pseudo_hash VARCHAR(64),
    buyer_pseudo_hash VARCHAR(64),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.market_prices_anonymized
    ADD COLUMN IF NOT EXISTS volume_bracket TEXT NOT NULL DEFAULT 'No especificado',
    ADD COLUMN IF NOT EXISTS commune TEXT NOT NULL DEFAULT 'Chillán',
    ADD COLUMN IF NOT EXISTS producer_pseudo_hash VARCHAR(64),
    ADD COLUMN IF NOT EXISTS buyer_pseudo_hash VARCHAR(64),
    ADD COLUMN IF NOT EXISTS transaction_date DATE NOT NULL DEFAULT CURRENT_DATE;

CREATE INDEX IF NOT EXISTS idx_anonymized_privacy_agg
    ON public.market_prices_anonymized(crop_type, unit, commune, transaction_date DESC);

CREATE INDEX IF NOT EXISTS idx_anonymized_region_agg
    ON public.market_prices_anonymized(region, crop_type, unit, transaction_date DESC);

-- 4. Políticas RLS estrictas (Prohibido SELECT directo de registros individuales)
-- Eliminamos explícitamente TODOS los nombres heredados de 20261022000000 para evitar
-- que políticas permisivas sobrevivan por combinación OR en PostgreSQL.
ALTER TABLE public.escrow_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_prices_anonymized ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica de precios anonimizados de mercado" ON public.market_prices_anonymized;
DROP POLICY IF EXISTS "Lectura publica de precios anonimizados" ON public.market_prices_anonymized;
DROP POLICY IF EXISTS "Sin lectura directa de registros anonimizados" ON public.market_prices_anonymized;

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.market_prices_anonymized FROM public, anon, authenticated;

CREATE POLICY "Sin lectura directa de registros anonimizados"
    ON public.market_prices_anonymized
    FOR SELECT
    TO anon, authenticated
    USING (false);

DROP POLICY IF EXISTS "Los participantes pueden ver sus propias transacciones escrow" ON public.escrow_transactions;
DROP POLICY IF EXISTS "Participantes ven sus propios contratos Escrow" ON public.escrow_transactions;
DROP POLICY IF EXISTS "Los usuarios autenticados pueden crear solicitudes escrow como comprador" ON public.escrow_transactions;
DROP POLICY IF EXISTS "Compradores pueden iniciar contratos Escrow" ON public.escrow_transactions;
DROP POLICY IF EXISTS "Los participantes pueden actualizar el estado de su escrow" ON public.escrow_transactions;

REVOKE UPDATE, DELETE ON public.escrow_transactions FROM public, anon, authenticated;

CREATE POLICY "Participantes ven sus propios contratos Escrow"
    ON public.escrow_transactions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = buyer_id OR auth.uid() = producer_id);

CREATE POLICY "Compradores pueden iniciar contratos Escrow"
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

-- 5. Trigger de disociación idempotente con pseudónimos rotados mensualmente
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
            v_producer_hash := encode(digest(COALESCE(NEW.producer_id::text, 'deleted_producer_' || NEW.id::text) || v_monthly_salt, 'sha256'), 'hex');
            v_buyer_hash := encode(digest(COALESCE(NEW.buyer_id::text, 'deleted_buyer_' || NEW.id::text) || v_monthly_salt, 'sha256'), 'hex');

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

DROP TRIGGER IF EXISTS trg_disassociate_escrow_market_price ON public.escrow_transactions;
CREATE TRIGGER trg_disassociate_escrow_market_price
    BEFORE UPDATE OF status ON public.escrow_transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.disassociate_escrow_to_market_price();

-- 6. RPC de agregación estadística por productor independiente (k >= 3 productores, >= 2 compradores)
CREATE OR REPLACE FUNCTION public.get_collaborative_market_metrics(
    p_crop_type TEXT DEFAULT NULL,
    p_location TEXT DEFAULT NULL,
    p_days_window INT DEFAULT 30
)
RETURNS TABLE (
    crop_type TEXT,
    unit TEXT,
    scope TEXT,
    location_name TEXT,
    min_price NUMERIC,
    max_price NUMERIC,
    avg_price NUMERIC,
    independent_producers BIGINT,
    last_updated DATE
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_days INT;
    v_crop TEXT;
    v_loc TEXT;
BEGIN
    v_days := LEAST(GREATEST(COALESCE(p_days_window, 30), 7), 365);
    v_crop := NULLIF(TRIM(COALESCE(p_crop_type, '')), '');
    v_loc := NULLIF(TRIM(COALESCE(p_location, '')), '');

    -- Nivel 1: Agregación Comunal (si cumple >= 3 productores independientes y >= 2 compradores)
    -- Primero colapsamos múltiples ventas de un mismo productor en un único valor representativo
    RETURN QUERY
    WITH base_filtered AS (
        SELECT
            m.crop_type,
            m.unit,
            m.commune,
            m.region,
            m.price_per_unit,
            COALESCE(NULLIF(m.producer_pseudo_hash, ''), '__unhashed_producer__') AS p_hash,
            COALESCE(NULLIF(m.buyer_pseudo_hash, ''), '__unhashed_buyer__') AS b_hash,
            m.transaction_date
        FROM public.market_prices_anonymized m
        WHERE m.transaction_date >= (CURRENT_DATE - v_days)
          AND (v_crop IS NULL OR LOWER(m.crop_type) = LOWER(v_crop))
          AND (v_loc IS NULL OR LOWER(m.commune) = LOWER(v_loc) OR LOWER(m.region) = LOWER(v_loc))
    ),
    comunal_per_producer AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.commune,
            bf.p_hash,
            AVG(bf.price_per_unit) AS producer_avg_price,
            MAX(bf.transaction_date) AS producer_last_date
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.commune, bf.p_hash
    ),
    comunal_buyer_counts AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.commune,
            COUNT(DISTINCT bf.b_hash) AS distinct_buyers
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.commune
    ),
    comunal_agg AS (
        SELECT
            cp.crop_type,
            cp.unit,
            'Comunal'::TEXT AS scope,
            cp.commune AS location_name,
            ROUND(MIN(cp.producer_avg_price) / 10.0) * 10 AS min_price,
            ROUND(MAX(cp.producer_avg_price) / 10.0) * 10 AS max_price,
            ROUND(AVG(cp.producer_avg_price) / 10.0) * 10 AS avg_price,
            COUNT(*)::BIGINT AS independent_producers,
            MAX(cp.producer_last_date) AS last_updated
        FROM comunal_per_producer cp
        JOIN comunal_buyer_counts cb
          ON cb.crop_type = cp.crop_type AND cb.unit = cp.unit AND cb.commune = cp.commune
        WHERE cb.distinct_buyers >= 2
        GROUP BY cp.crop_type, cp.unit, cp.commune
        HAVING COUNT(*) >= 3
    ),
    -- Nivel 2: Fallback Regional cuando no se cumple k >= 3 a nivel comunal
    regional_per_producer AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.region,
            bf.p_hash,
            AVG(bf.price_per_unit) AS producer_avg_price,
            MAX(bf.transaction_date) AS producer_last_date
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.region, bf.p_hash
    ),
    regional_buyer_counts AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.region,
            COUNT(DISTINCT bf.b_hash) AS distinct_buyers
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.region
    ),
    regional_agg AS (
        SELECT
            rp.crop_type,
            rp.unit,
            'Regional'::TEXT AS scope,
            rp.region AS location_name,
            ROUND(MIN(rp.producer_avg_price) / 10.0) * 10 AS min_price,
            ROUND(MAX(rp.producer_avg_price) / 10.0) * 10 AS max_price,
            ROUND(AVG(rp.producer_avg_price) / 10.0) * 10 AS avg_price,
            COUNT(*)::BIGINT AS independent_producers,
            MAX(rp.producer_last_date) AS last_updated
        FROM regional_per_producer rp
        JOIN regional_buyer_counts rb
          ON rb.crop_type = rp.crop_type AND rb.unit = rp.unit AND rb.region = rp.region
        WHERE rb.distinct_buyers >= 2
        GROUP BY rp.crop_type, rp.unit, rp.region
        HAVING COUNT(*) >= 3
    )
    SELECT * FROM comunal_agg
    UNION ALL
    SELECT r.* FROM regional_agg r
    WHERE NOT EXISTS (
        SELECT 1 FROM comunal_agg c
        WHERE c.crop_type = r.crop_type AND c.unit = r.unit
    )
    ORDER BY crop_type ASC, unit ASC;
END;
$$;

-- 7. RPC de evolución histórica diaria/periódica sujeta a las mismas reglas de privacidad
CREATE OR REPLACE FUNCTION public.get_collaborative_price_history(
    p_crop_type TEXT DEFAULT NULL,
    p_location TEXT DEFAULT NULL,
    p_days_window INT DEFAULT 30
)
RETURNS TABLE (
    bucket_date DATE,
    crop_type TEXT,
    unit TEXT,
    avg_price NUMERIC,
    min_price NUMERIC,
    max_price NUMERIC,
    independent_producers BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_days INT;
    v_crop TEXT;
    v_loc TEXT;
BEGIN
    v_days := LEAST(GREATEST(COALESCE(p_days_window, 30), 7), 365);
    v_crop := NULLIF(TRIM(COALESCE(p_crop_type, '')), '');
    v_loc := NULLIF(TRIM(COALESCE(p_location, '')), '');

    RETURN QUERY
    WITH base_filtered AS (
        SELECT
            m.transaction_date,
            m.crop_type,
            m.unit,
            m.price_per_unit,
            COALESCE(NULLIF(m.producer_pseudo_hash, ''), '__unhashed_producer__') AS p_hash,
            COALESCE(NULLIF(m.buyer_pseudo_hash, ''), '__unhashed_buyer__') AS b_hash
        FROM public.market_prices_anonymized m
        WHERE m.transaction_date >= (CURRENT_DATE - v_days)
          AND (v_crop IS NULL OR LOWER(m.crop_type) = LOWER(v_crop))
          AND (v_loc IS NULL OR LOWER(m.commune) = LOWER(v_loc) OR LOWER(m.region) = LOWER(v_loc))
    ),
    per_producer_day AS (
        SELECT
            bf.transaction_date,
            bf.crop_type,
            bf.unit,
            bf.p_hash,
            AVG(bf.price_per_unit) AS producer_avg_price
        FROM base_filtered bf
        GROUP BY bf.transaction_date, bf.crop_type, bf.unit, bf.p_hash
    ),
    buyers_day AS (
        SELECT
            bf.transaction_date,
            bf.crop_type,
            bf.unit,
            COUNT(DISTINCT bf.b_hash) AS distinct_buyers
        FROM base_filtered bf
        GROUP BY bf.transaction_date, bf.crop_type, bf.unit
    )
    SELECT
        pp.transaction_date AS bucket_date,
        pp.crop_type,
        pp.unit,
        ROUND(AVG(pp.producer_avg_price) / 10.0) * 10 AS avg_price,
        ROUND(MIN(pp.producer_avg_price) / 10.0) * 10 AS min_price,
        ROUND(MAX(pp.producer_avg_price) / 10.0) * 10 AS max_price,
        COUNT(*)::BIGINT AS independent_producers
    FROM per_producer_day pp
    JOIN buyers_day bd
      ON bd.transaction_date = pp.transaction_date
     AND bd.crop_type = pp.crop_type
     AND bd.unit = pp.unit
    WHERE bd.distinct_buyers >= 2
    GROUP BY pp.transaction_date, pp.crop_type, pp.unit
    HAVING COUNT(*) >= 3
    ORDER BY pp.transaction_date ASC, pp.crop_type ASC;
END;
$$;

-- Permisos explícitos de ejecución
REVOKE ALL ON FUNCTION public.get_collaborative_market_metrics(TEXT, TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_collaborative_market_metrics(TEXT, TEXT, INT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_collaborative_price_history(TEXT, TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_collaborative_price_history(TEXT, TEXT, INT) TO anon, authenticated;

COMMIT;

-- ==============================================================================
-- CLASIFICACIÓN DE REVERSIÓN (H-03): MIGRACIÓN FORWARD-ONLY
-- ==============================================================================
-- Esta migración agrega columnas/restricciones CHECK, modifica claves foráneas
-- (ON DELETE SET NULL), crea funciones/triggers y reemplaza políticas previas de
-- 20261022000000. No es reversible automáticamente con un DROP parcial sin snapshot
-- previo porque alteraría privilegios GRANT/REVOKE, restricciones CHECK y hashes.
-- En caso de incidente post-aplicación, utilizar PITR / snapshot previo a la
-- migración o aplicar un parche SQL forward-fix específico manteniendo el cierre
-- directo de market_prices_anonymized y la máquina de estados Escrow.
-- ==============================================================================


-- >>> INICIO: supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql <<<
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


-- >>> INICIO: supabase/migrations/20261212000001_chat_contact_filter_payments_and_compliance.sql <<<
-- ==============================================================================
-- AGROMATCH — MIGRACIÓN DE CUMPLIMIENTO LEGAL, FILTRO ANTI-CONTACTO EN BD,
--             PASARELA TRANSBANK WEBPAY PLUS SANDBOX Y OBSERVATORIO FNE (DL 211)
-- Fecha: 2026-12-12
-- Clasificación de reversión (H-03): FORWARD-ONLY (no reversible automáticamente)
-- Compatibilidad Supabase Cloud (R-01 / R-02): opera exclusivamente sobre `public.*`
-- ==============================================================================
-- ALCANCE NORMATIVO:
--   1. Anti-desintermediación en doble capa (Art. 19 N.° 21 CPR / Ley 19.496):
--      Trigger SQL BEFORE INSERT OR UPDATE en `messages`, `products`,
--      `purchase_orders` y `profiles` que bloquea teléfonos, correos, URLs y
--      plataformas externas incluso si se intenta evadir la interfaz React.
--   2. Pagos Transbank Webpay Plus Sandbox / Producción (Art. 39 LGB / DS 6/2021):
--      Columnas de trazabilidad de pago y comisiones en `escrow_transactions`,
--      tabla idempotente `payment_webhook_events` y RPCs atómicas reservadas a
--      `service_role` (`confirm_transbank_payment`, `cancel_transbank_payment`)
--      con descuento atómico de `products.stock_kg` mediante `FOR UPDATE`.
--   3. Observatorio Referencial Histórico (DL N.° 211 FNE, Ley N.° 19.220 CMF,
--      Ley N.° 19.628 vigente y Ley N.° 21.719 con vigencia 15-10-2027 según
--      Ley N.° 21.855):
--      - Elimina la sal hardcodeada por secreto aleatorio mensual en
--        `public.privacy_monthly_salts` (256 bits vía `gen_random_bytes(32)` + HMAC).
--      - Eleva umbral FNE a `k >= 5` productores independientes (peso máx. <= 20 %).
--      - Aplica rezago histórico mínimo de 7 días (`transaction_date <= CURRENT_DATE - 7`).
--      - Usa rango intercuartílico P25–P75 cuando `5 <= k < 10` para impedir
--        despeje algebraico de precios rivales.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. FILTRO ANTI-CONTACTO EN BASE DE DATOS (DOBLE CAPA INEVADIBLE)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.contains_prohibited_contact_info(p_text TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean TEXT;
    v_stripped TEXT;
BEGIN
    IF p_text IS NULL OR LENGTH(TRIM(p_text)) = 0 THEN
        RETURN FALSE;
    END IF;

    -- Quitar caracteres invisibles zero-width y normalizar dígitos emoji
    v_clean := regexp_replace(p_text, E'[\u200B-\u200D\uFEFF\u00AD]', '', 'g');
    v_clean := replace(replace(replace(replace(replace(
               replace(replace(replace(replace(replace(
                 v_clean,
                 '0️⃣','0'),'1️⃣','1'),'2️⃣','2'),'3️⃣','3'),'4️⃣','4'),
                 '5️⃣','5'),'6️⃣','6'),'7️⃣','7'),'8️⃣','8'),'9️⃣','9');

    -- 1) Correos estándar u ofuscados ("arroba", proveedores de correo)
    IF v_clean ~* '[a-z0-9._%+-]+\s*@\s*[a-z0-9.-]+\.[a-z]{2,}'
       OR v_clean ~* '\m(arroba|gmail|hotmail|outlook|yahoo|icloud|protonmail)\M'
       OR v_clean ~* '(\[at\]|\(at\)|\[a\]|\(a\))' THEN
        RETURN TRUE;
    END IF;

    -- 2) Plataformas externas, mensajería y handles @usuario
    IF v_clean ~* '\m(whats\s*app|wsp|wasap|watsap|guasap|wsap|wapp|telegram|tlgrm|instagram|insta|facebook|messenger|tiktok|signal|wechat|skype)\M'
       OR v_clean ~* '(^|[\s,;(])@[a-z0-9._]{3,30}\M' THEN
        RETURN TRUE;
    END IF;

    -- 3) Enlaces externos y dominios web
    IF v_clean ~* '(https?://|www\.)\S+'
       OR v_clean ~* '\m(wa\.me|t\.me|ig\.me|fb\.me|bit\.ly|tinyurl\.com|linktr\.ee)\M'
       OR v_clean ~* '\m[a-z0-9-]{2,}\.(cl|com|net|org|io|me|app|site|online)\M' THEN
        RETURN TRUE;
    END IF;

    -- 4) Teléfonos chilenos explícitos (+56 9..., 569..., +56 2/42..., 9 XXXX XXXX)
    IF v_clean ~ '(\+?\s*5\s*6)[\s.\-_/()]*9([\s.\-_/()]*[0-9]){7,8}\M'
       OR v_clean ~ '(\+?\s*5\s*6)[\s.\-_/()]*(2|3[2-5]|4[1-5]|5[1-8]|6[1-7]|7[1-5])([\s.\-_/()]*[0-9]){6,7}\M'
       OR v_clean ~ '(^|[^$0-9.,])(0?\s*9)([\s.\-_/()]*[0-9]){8}([^0-9]|$)' THEN
        RETURN TRUE;
    END IF;

    -- 5) Teléfonos dictados con palabras en español (>= 6 dígitos seguidos)
    IF v_clean ~* '\m(cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)([\s,.-]+(cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)){5,}\M' THEN
        RETURN TRUE;
    END IF;

    -- 6) Secuencias genéricas de 8 a 12 dígitos tras excluir precios CLP, fechas y cantidades agrícolas
    v_stripped := regexp_replace(v_clean, '(\$|clp\s*)[0-9]{1,3}([.,][0-9]{3})*([.,][0-9]{1,2})?', ' ', 'gi');
    v_stripped := regexp_replace(v_stripped, '\m[0-9]{1,3}([.,][0-9]{3})*\s*(clp|pesos)\M', ' ', 'gi');
    v_stripped := regexp_replace(v_stripped, '\m[0-9]{1,2}[/-][0-9]{1,2}[/-][0-9]{2,4}\M', ' ', 'g');
    v_stripped := regexp_replace(v_stripped, '\m[0-9]+([.,][0-9]+)?\s*(kg|kilos?|kilogramos?|ton|toneladas?|sacos?|cajas?|mallas?|unidades?|hect[aá]reas?|ha|km)\M', ' ', 'gi');

    IF v_stripped ~ '([0-9][\s.\-_/()]*){8,12}' THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$;

REVOKE ALL ON FUNCTION public.contains_prohibited_contact_info(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.contains_prohibited_contact_info(TEXT) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.enforce_no_contact_info_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF TG_TABLE_NAME = 'messages' THEN
        IF public.contains_prohibited_contact_info(NEW.content) THEN
            RAISE EXCEPTION 'Por seguridad, no está permitido compartir teléfonos, correos, enlaces ni redes externas por el chat.'
                USING ERRCODE = '22023';
        END IF;
    ELSIF TG_TABLE_NAME = 'products' THEN
        IF public.contains_prohibited_contact_info(NEW.name)
           OR public.contains_prohibited_contact_info(NEW.description) THEN
            RAISE EXCEPTION 'Por seguridad, no está permitido publicar teléfonos, correos ni redes externas en la descripción de la cosecha.'
                USING ERRCODE = '22023';
        END IF;
    ELSIF TG_TABLE_NAME = 'purchase_orders' THEN
        IF public.contains_prohibited_contact_info(NEW.product_name) THEN
            RAISE EXCEPTION 'Por seguridad, no está permitido publicar datos de contacto en la orden de demanda.'
                USING ERRCODE = '22023';
        END IF;
    ELSIF TG_TABLE_NAME = 'profiles' THEN
        IF public.contains_prohibited_contact_info(NEW.full_name) THEN
            RAISE EXCEPTION 'El nombre de perfil no puede contener teléfonos, correos ni redes sociales.'
                USING ERRCODE = '22023';
        END IF;
    ELSIF TG_TABLE_NAME = 'escrow_transactions' THEN
        IF public.contains_prohibited_contact_info(NEW.crop_type) THEN
            RAISE EXCEPTION 'La orden no puede contener teléfonos, correos ni redes externas.'
                USING ERRCODE = '22023';
        END IF;
        -- Límite de cantidad: una orden de venta vinculada a una petición de compra no puede exceder desired_kg
        IF NEW.purchase_order_id IS NOT NULL THEN
            IF NEW.quantity_units > COALESCE(
                (SELECT po.desired_kg FROM public.purchase_orders po WHERE po.id = NEW.purchase_order_id),
                NEW.quantity_units
            ) THEN
                RAISE EXCEPTION 'La cantidad ofrecida excede los kilos solicitados en la petición de compra del cliente.'
                    USING ERRCODE = '22023';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_no_contact_info_trigger() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_block_contact_info_messages ON public.messages;
CREATE TRIGGER trg_block_contact_info_messages
    BEFORE INSERT OR UPDATE OF content ON public.messages
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_no_contact_info_trigger();

DROP TRIGGER IF EXISTS trg_block_contact_info_products ON public.products;
CREATE TRIGGER trg_block_contact_info_products
    BEFORE INSERT OR UPDATE OF name, description ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_no_contact_info_trigger();

DROP TRIGGER IF EXISTS trg_block_contact_info_purchase_orders ON public.purchase_orders;
CREATE TRIGGER trg_block_contact_info_purchase_orders
    BEFORE INSERT OR UPDATE OF product_name ON public.purchase_orders
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_no_contact_info_trigger();

DROP TRIGGER IF EXISTS trg_block_contact_info_profiles ON public.profiles;
CREATE TRIGGER trg_block_contact_info_profiles
    BEFORE INSERT OR UPDATE OF full_name ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_no_contact_info_trigger();

DROP TRIGGER IF EXISTS trg_block_contact_info_escrow ON public.escrow_transactions;
CREATE TRIGGER trg_block_contact_info_escrow
    BEFORE INSERT OR UPDATE OF crop_type ON public.escrow_transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_no_contact_info_trigger();

-- Registro auditable de aceptación de Términos y Política de Privacidad en public.profiles (DS N.° 6/2021)
-- Nota sobre retención tributaria (arts. 17 y 200 Código Tributario): cuando un usuario elimina su cuenta
-- vía `delete_own_account()`, `escrow_transactions` usa `ON DELETE SET NULL`, preservando el registro
-- contable/financiero disociado sin bloquear el derecho de supresión de cuenta.
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS terms_version TEXT;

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
    v_terms_version TEXT;
    v_terms_at TIMESTAMPTZ;
BEGIN
    v_raw_name := TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
    IF v_raw_name = '' THEN
        v_raw_name := COALESCE(NULLIF(TRIM(split_part(COALESCE(NEW.email, ''), '@', 1)), ''), 'Usuario');
    END IF;
    v_safe_name := LEFT(v_raw_name, 120);
    -- Evitar que un correo con dígitos o palabras bloqueadas rompa el alta en auth.users
    IF public.contains_prohibited_contact_info(v_safe_name) THEN
        v_safe_name := 'Usuario AgroMatch';
    END IF;

    v_requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'cliente');
    v_safe_role := CASE
        WHEN v_requested_role = 'productor' THEN 'productor'
        ELSE 'cliente'
    END;

    v_terms_version := NULLIF(LEFT(TRIM(COALESCE(NEW.raw_user_meta_data->>'terms_version', '')), 40), '');
    BEGIN
        v_terms_at := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'terms_accepted_at', '')), '')::TIMESTAMPTZ;
    EXCEPTION
        WHEN others THEN
            v_terms_at := NULL;
    END;

    INSERT INTO public.profiles (id, full_name, role, terms_accepted_at, terms_version)
    VALUES (NEW.id, v_safe_name, v_safe_role, v_terms_at, v_terms_version)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. EXTENSIÓN DE PAGOS TRANSBANK WEBPAY PLUS Y ÓRDENES DE VENTA DE PRODUCTORES
-- ------------------------------------------------------------------------------
ALTER TABLE public.escrow_transactions
    ADD COLUMN IF NOT EXISTS purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS initiated_by TEXT NOT NULL DEFAULT 'buyer',
    ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT 'none',
    ADD COLUMN IF NOT EXISTS payment_environment TEXT NOT NULL DEFAULT 'integration',
    ADD COLUMN IF NOT EXISTS buy_order TEXT,
    ADD COLUMN IF NOT EXISTS payment_token TEXT,
    ADD COLUMN IF NOT EXISTS payment_status TEXT,
    ADD COLUMN IF NOT EXISTS authorization_code TEXT,
    ADD COLUMN IF NOT EXISTS card_last4 TEXT,
    ADD COLUMN IF NOT EXISTS payment_type_code TEXT,
    ADD COLUMN IF NOT EXISTS installments_number INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS platform_fee_rate NUMERIC(5, 4) NOT NULL DEFAULT 0.0350,
    ADD COLUMN IF NOT EXISTS platform_fee_clp NUMERIC(14, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS platform_fee_iva_clp NUMERIC(14, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS net_producer_clp NUMERIC(14, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

ALTER TABLE public.escrow_transactions
    DROP CONSTRAINT IF EXISTS escrow_transactions_initiated_by_check;
ALTER TABLE public.escrow_transactions
    ADD CONSTRAINT escrow_transactions_initiated_by_check CHECK (initiated_by IN ('buyer', 'producer'));

CREATE INDEX IF NOT EXISTS idx_escrow_purchase_order_id
    ON public.escrow_transactions(purchase_order_id);

-- Política RLS adicional: permite a productores autenticados emitir una Orden de Venta
-- (status='pending', initiated_by='producer') dirigida a un cliente que publicó demanda o chatea.
DROP POLICY IF EXISTS "escrow_insert_producer_sales_order" ON public.escrow_transactions;
CREATE POLICY "escrow_insert_producer_sales_order"
    ON public.escrow_transactions
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = producer_id
        AND public.current_user_role() = 'productor'
        AND initiated_by = 'producer'
        AND buyer_id IS NOT NULL
        AND producer_id IS NOT NULL
        AND buyer_id <> producer_id
        AND status = 'pending'
        AND disassociated_at IS NULL
        AND completed_at IS NULL
    );

-- Actualizar transition_escrow_status para que el productor también pueda anular una
-- orden de venta emitida por él mientras siga en estado 'pending' (no pagada).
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

        IF p_next_status = 'cancelled' AND NOT (
            v_row.status = 'pending'
            AND (
                v_uid = v_row.buyer_id
                OR (v_uid = v_row.producer_id AND v_row.initiated_by = 'producer')
            )
        ) THEN
            RAISE EXCEPTION 'Solo el comprador (o el productor emisor mientras esté pendiente) puede cancelar.' USING ERRCODE = '42501';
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

-- RPC segura para asociar un inicio de pago Webpay a una orden de venta pendiente ya emitida por el productor
-- sin reabrir UPDATE directo ni permitir alterar cantidad, precio o partes.
CREATE OR REPLACE FUNCTION public.attach_transbank_checkout_to_order(
    p_order_id UUID,
    p_payment_provider TEXT,
    p_payment_environment TEXT,
    p_buy_order TEXT,
    p_payment_token TEXT,
    p_platform_fee_rate NUMERIC,
    p_platform_fee_clp NUMERIC,
    p_platform_fee_iva_clp NUMERIC,
    p_net_producer_clp NUMERIC,
    p_consent_anonymized_stats BOOLEAN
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
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden de venta no encontrada.' USING ERRCODE = 'P0002';
    END IF;

    IF NOT v_is_service AND (v_uid IS NULL OR v_uid <> v_row.buyer_id) THEN
        RAISE EXCEPTION 'Solo el comprador destinatario puede iniciar el pago de esta orden.' USING ERRCODE = '42501';
    END IF;

    IF v_row.status <> 'pending' THEN
        RAISE EXCEPTION 'Esta orden ya no se encuentra pendiente de pago (estado actual: %).', v_row.status USING ERRCODE = '22023';
    END IF;

    UPDATE public.escrow_transactions
    SET payment_provider = COALESCE(NULLIF(TRIM(p_payment_provider), ''), 'transbank_webpay_sandbox'),
        payment_environment = COALESCE(NULLIF(TRIM(p_payment_environment), ''), 'integration'),
        buy_order = p_buy_order,
        payment_token = p_payment_token,
        payment_status = 'INITIALIZED',
        platform_fee_rate = COALESCE(p_platform_fee_rate, 0.0350),
        platform_fee_clp = COALESCE(p_platform_fee_clp, 0),
        platform_fee_iva_clp = COALESCE(p_platform_fee_iva_clp, 0),
        net_producer_clp = COALESCE(p_net_producer_clp, 0),
        consent_anonymized_stats = COALESCE(p_consent_anonymized_stats, false),
        terms_accepted_at = timezone('utc'::text, now()),
        updated_at = timezone('utc'::text, now())
    WHERE id = v_row.id
    RETURNING * INTO v_row;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.attach_transbank_checkout_to_order(UUID, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attach_transbank_checkout_to_order(UUID, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC, BOOLEAN) TO authenticated, service_role;

-- Publicación Realtime idempotente para public.escrow_transactions (R-03)
-- Permite que una orden de venta emitida por un productor aparezca al instante en el Panel y Chat del cliente.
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
          AND tablename = 'escrow_transactions'
    ) THEN
        BEGIN
            EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.escrow_transactions';
        EXCEPTION
            WHEN insufficient_privilege THEN
                RAISE NOTICE 'Privilegios insuficientes para alterar supabase_realtime (%). Activar Realtime para public.escrow_transactions en Dashboard.', SQLERRM;
        END;
    END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_escrow_buy_order
    ON public.escrow_transactions(buy_order)
    WHERE buy_order IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_escrow_payment_token
    ON public.escrow_transactions(payment_token)
    WHERE payment_token IS NOT NULL;

-- Tabla de idempotencia y auditoría de eventos de pasarela (acceso exclusivo service_role)
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL,
    provider_event_id TEXT NOT NULL UNIQUE,
    escrow_id UUID REFERENCES public.escrow_transactions(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL,
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_webhook_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.payment_webhook_events TO service_role;

-- RPC atómica e idempotente para confirmar un pago aprobado en Transbank y descontar stock
CREATE OR REPLACE FUNCTION public.confirm_transbank_payment(
    p_payment_token TEXT,
    p_buy_order TEXT,
    p_amount NUMERIC,
    p_authorization_code TEXT,
    p_card_last4 TEXT,
    p_payment_type_code TEXT,
    p_installments_number INT DEFAULT 0,
    p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS public.escrow_transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_order public.escrow_transactions;
    v_event_id TEXT;
BEGIN
    IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
       AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
        RAISE EXCEPTION 'No autorizado: confirmación de pago reservada al servidor.'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_order
    FROM public.escrow_transactions
    WHERE payment_token = p_payment_token
       OR (p_buy_order IS NOT NULL AND buy_order = p_buy_order)
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden de pago no encontrada para el token recibido.'
            USING ERRCODE = 'P0002';
    END IF;

    -- Idempotencia: si ya salió de pending, retornar registro sin volver a descontar stock
    IF v_order.status <> 'pending' THEN
        RETURN v_order;
    END IF;

    IF ABS(COALESCE(v_order.total_amount, 0) - COALESCE(p_amount, 0)) > 1 THEN
        RAISE EXCEPTION 'El monto autorizado por Transbank (%) no coincide con la orden (%).', p_amount, v_order.total_amount
            USING ERRCODE = '22023';
    END IF;

    -- Descuento atómico de stock con bloqueo de fila en public.products
    IF v_order.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_kg = GREATEST(0, stock_kg - v_order.quantity_units)
        WHERE id = v_order.product_id;
    END IF;

    UPDATE public.escrow_transactions
    SET status = 'funds_held',
        payment_status = 'AUTHORIZED',
        authorization_code = NULLIF(TRIM(COALESCE(p_authorization_code, '')), ''),
        card_last4 = NULLIF(TRIM(COALESCE(p_card_last4, '')), ''),
        payment_type_code = NULLIF(TRIM(COALESCE(p_payment_type_code, '')), ''),
        installments_number = COALESCE(p_installments_number, 0),
        paid_at = timezone('utc'::text, now()),
        updated_at = timezone('utc'::text, now())
    WHERE id = v_order.id
    RETURNING * INTO v_order;

    v_event_id := 'tbk_commit_' || COALESCE(NULLIF(TRIM(p_payment_token), ''), v_order.id::text);
    INSERT INTO public.payment_webhook_events (provider, provider_event_id, escrow_id, event_type, payload_json)
    VALUES ('transbank_webpay', v_event_id, v_order.id, 'AUTHORIZED', COALESCE(p_payload, '{}'::jsonb))
    ON CONFLICT (provider_event_id) DO NOTHING;

    RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_transbank_payment(TEXT, TEXT, NUMERIC, TEXT, TEXT, TEXT, INT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_transbank_payment(TEXT, TEXT, NUMERIC, TEXT, TEXT, TEXT, INT, JSONB) TO service_role;

CREATE OR REPLACE FUNCTION public.cancel_transbank_payment(
    p_payment_token TEXT,
    p_buy_order TEXT,
    p_reason TEXT,
    p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_order public.escrow_transactions;
    v_safe_reason TEXT;
    v_event_id TEXT;
BEGIN
    IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
       AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
        RAISE EXCEPTION 'No autorizado: cancelación desde pasarela reservada al servidor.'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_order
    FROM public.escrow_transactions
    WHERE (p_payment_token IS NOT NULL AND payment_token = p_payment_token)
       OR (p_buy_order IS NOT NULL AND buy_order = p_buy_order)
    FOR UPDATE;

    IF NOT FOUND OR v_order.status <> 'pending' THEN
        RETURN;
    END IF;

    v_safe_reason := CASE
        WHEN UPPER(COALESCE(p_reason, '')) IN ('ABORTED', 'TIMEOUT', 'FAILED') THEN UPPER(p_reason)
        ELSE 'FAILED'
    END;

    UPDATE public.escrow_transactions
    SET status = 'cancelled',
        payment_status = v_safe_reason,
        updated_at = timezone('utc'::text, now())
    WHERE id = v_order.id;

    v_event_id := 'tbk_cancel_' || v_safe_reason || '_' || v_order.id::text;
    INSERT INTO public.payment_webhook_events (provider, provider_event_id, escrow_id, event_type, payload_json)
    VALUES ('transbank_webpay', v_event_id, v_order.id, v_safe_reason, COALESCE(p_payload, '{}'::jsonb))
    ON CONFLICT (provider_event_id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_transbank_payment(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_transbank_payment(TEXT, TEXT, TEXT, JSONB) TO service_role;

-- ------------------------------------------------------------------------------
-- 3. OBSERVATORIO REFERENCIAL: SECRETO CRIPTOGRÁFICO MENSUAL + FNE SAFE HARBOR
-- ------------------------------------------------------------------------------
-- Almacén privado de sales criptográficas aleatorias de 256 bits por mes.
-- Elimina por completo la sal hardcodeada en el repositorio público.
CREATE TABLE IF NOT EXISTS public.privacy_monthly_salts (
    month_key TEXT PRIMARY KEY,
    salt_secret TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.privacy_monthly_salts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.privacy_monthly_salts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.privacy_monthly_salts TO service_role;

CREATE OR REPLACE FUNCTION public.get_or_create_monthly_privacy_salt(p_month TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
    v_secret TEXT;
BEGIN
    SELECT salt_secret INTO v_secret
    FROM public.privacy_monthly_salts
    WHERE month_key = p_month;

    IF v_secret IS NULL THEN
        INSERT INTO public.privacy_monthly_salts (month_key, salt_secret)
        VALUES (p_month, encode(gen_random_bytes(32), 'hex'))
        ON CONFLICT (month_key) DO NOTHING;

        SELECT salt_secret INTO v_secret
        FROM public.privacy_monthly_salts
        WHERE month_key = p_month;
    END IF;

    RETURN v_secret;
END;
$$;

REVOKE ALL ON FUNCTION public.get_or_create_monthly_privacy_salt(TEXT) FROM PUBLIC, anon, authenticated;

-- Actualizar trigger de disociación para usar HMAC-SHA256 con secreto mensual aleatorio
CREATE OR REPLACE FUNCTION public.disassociate_escrow_to_market_price()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
    v_volume_bracket TEXT;
    v_month_key TEXT;
    v_monthly_secret TEXT;
    v_producer_hash VARCHAR(64);
    v_buyer_hash VARCHAR(64);
BEGIN
    IF (NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') AND NEW.disassociated_at IS NULL) THEN
        IF (NEW.consent_anonymized_stats IS TRUE) THEN
            v_month_key := to_char(CURRENT_DATE, 'YYYY-MM');
            v_monthly_secret := public.get_or_create_monthly_privacy_salt(v_month_key);

            v_producer_hash := encode(
                hmac(
                    convert_to(COALESCE(NEW.producer_id::text, 'deleted_producer_' || NEW.id::text), 'utf8'),
                    convert_to(v_monthly_secret, 'utf8'),
                    'sha256'
                ),
                'hex'
            );
            v_buyer_hash := encode(
                hmac(
                    convert_to(COALESCE(NEW.buyer_id::text, 'deleted_buyer_' || NEW.id::text), 'utf8'),
                    convert_to(v_monthly_secret, 'utf8'),
                    'sha256'
                ),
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

-- Actualizar RPCs del Observatorio Referencial Histórico:
--   - k >= 5 productores independientes (peso máx. <= 20 % según criterio FNE DL 211)
--   - >= 2 compradores independientes
--   - Rezago histórico mínimo de 7 días (sin precios corrientes del mismo día)
--   - Rango P25–P75 cuando 5 <= k < 10 (evita despeje algebraico de precios rivales)
CREATE OR REPLACE FUNCTION public.get_collaborative_market_metrics(
    p_crop_type TEXT DEFAULT NULL,
    p_location TEXT DEFAULT NULL,
    p_days_window INT DEFAULT 30
)
RETURNS TABLE (
    crop_type TEXT,
    unit TEXT,
    scope TEXT,
    location_name TEXT,
    min_price NUMERIC,
    max_price NUMERIC,
    avg_price NUMERIC,
    independent_producers BIGINT,
    last_updated DATE
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_days INT;
    v_crop TEXT;
    v_loc TEXT;
    v_lag_days CONSTANT INT := 7;
BEGIN
    v_days := LEAST(GREATEST(COALESCE(p_days_window, 30), 14), 365);
    v_crop := NULLIF(TRIM(COALESCE(p_crop_type, '')), '');
    v_loc := NULLIF(TRIM(COALESCE(p_location, '')), '');

    RETURN QUERY
    WITH base_filtered AS (
        SELECT
            m.crop_type,
            m.unit,
            m.commune,
            m.region,
            m.price_per_unit,
            COALESCE(NULLIF(m.producer_pseudo_hash, ''), '__unhashed_producer__') AS p_hash,
            COALESCE(NULLIF(m.buyer_pseudo_hash, ''), '__unhashed_buyer__') AS b_hash,
            m.transaction_date
        FROM public.market_prices_anonymized m
        WHERE m.transaction_date >= (CURRENT_DATE - v_days)
          AND m.transaction_date <= (CURRENT_DATE - v_lag_days)
          AND (v_crop IS NULL OR LOWER(m.crop_type) = LOWER(v_crop))
          AND (v_loc IS NULL OR LOWER(m.commune) = LOWER(v_loc) OR LOWER(m.region) = LOWER(v_loc))
    ),
    comunal_per_producer AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.commune,
            bf.p_hash,
            AVG(bf.price_per_unit) AS producer_avg_price,
            MAX(bf.transaction_date) AS producer_last_date
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.commune, bf.p_hash
    ),
    comunal_buyer_counts AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.commune,
            COUNT(DISTINCT bf.b_hash) AS distinct_buyers
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.commune
    ),
    comunal_agg AS (
        SELECT
            cp.crop_type,
            cp.unit,
            'Comunal'::TEXT AS scope,
            cp.commune AS location_name,
            ROUND((
                CASE WHEN COUNT(*) < 10
                     THEN percentile_cont(0.25) WITHIN GROUP (ORDER BY cp.producer_avg_price)
                     ELSE MIN(cp.producer_avg_price)
                END
            )::NUMERIC / 10.0) * 10 AS min_price,
            ROUND((
                CASE WHEN COUNT(*) < 10
                     THEN percentile_cont(0.75) WITHIN GROUP (ORDER BY cp.producer_avg_price)
                     ELSE MAX(cp.producer_avg_price)
                END
            )::NUMERIC / 10.0) * 10 AS max_price,
            ROUND(AVG(cp.producer_avg_price) / 10.0) * 10 AS avg_price,
            COUNT(*)::BIGINT AS independent_producers,
            MAX(cp.producer_last_date) AS last_updated
        FROM comunal_per_producer cp
        JOIN comunal_buyer_counts cb
          ON cb.crop_type = cp.crop_type AND cb.unit = cp.unit AND cb.commune = cp.commune
        WHERE cb.distinct_buyers >= 2
        GROUP BY cp.crop_type, cp.unit, cp.commune
        HAVING COUNT(*) >= 5
    ),
    regional_per_producer AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.region,
            bf.p_hash,
            AVG(bf.price_per_unit) AS producer_avg_price,
            MAX(bf.transaction_date) AS producer_last_date
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.region, bf.p_hash
    ),
    regional_buyer_counts AS (
        SELECT
            bf.crop_type,
            bf.unit,
            bf.region,
            COUNT(DISTINCT bf.b_hash) AS distinct_buyers
        FROM base_filtered bf
        GROUP BY bf.crop_type, bf.unit, bf.region
    ),
    regional_agg AS (
        SELECT
            rp.crop_type,
            rp.unit,
            'Regional'::TEXT AS scope,
            rp.region AS location_name,
            ROUND((
                CASE WHEN COUNT(*) < 10
                     THEN percentile_cont(0.25) WITHIN GROUP (ORDER BY rp.producer_avg_price)
                     ELSE MIN(rp.producer_avg_price)
                END
            )::NUMERIC / 10.0) * 10 AS min_price,
            ROUND((
                CASE WHEN COUNT(*) < 10
                     THEN percentile_cont(0.75) WITHIN GROUP (ORDER BY rp.producer_avg_price)
                     ELSE MAX(rp.producer_avg_price)
                END
            )::NUMERIC / 10.0) * 10 AS max_price,
            ROUND(AVG(rp.producer_avg_price) / 10.0) * 10 AS avg_price,
            COUNT(*)::BIGINT AS independent_producers,
            MAX(rp.producer_last_date) AS last_updated
        FROM regional_per_producer rp
        JOIN regional_buyer_counts rb
          ON rb.crop_type = rp.crop_type AND rb.unit = rp.unit AND rb.region = rp.region
        WHERE rb.distinct_buyers >= 2
        GROUP BY rp.crop_type, rp.unit, rp.region
        HAVING COUNT(*) >= 5
    )
    SELECT * FROM comunal_agg
    UNION ALL
    SELECT r.* FROM regional_agg r
    WHERE NOT EXISTS (
        SELECT 1 FROM comunal_agg c
        WHERE c.crop_type = r.crop_type AND c.unit = r.unit
    )
    ORDER BY crop_type ASC, unit ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_collaborative_price_history(
    p_crop_type TEXT DEFAULT NULL,
    p_location TEXT DEFAULT NULL,
    p_days_window INT DEFAULT 30
)
RETURNS TABLE (
    bucket_date DATE,
    crop_type TEXT,
    unit TEXT,
    avg_price NUMERIC,
    min_price NUMERIC,
    max_price NUMERIC,
    independent_producers BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_days INT;
    v_crop TEXT;
    v_loc TEXT;
    v_lag_days CONSTANT INT := 7;
BEGIN
    v_days := LEAST(GREATEST(COALESCE(p_days_window, 30), 14), 365);
    v_crop := NULLIF(TRIM(COALESCE(p_crop_type, '')), '');
    v_loc := NULLIF(TRIM(COALESCE(p_location, '')), '');

    RETURN QUERY
    WITH base_filtered AS (
        SELECT
            m.transaction_date,
            m.crop_type,
            m.unit,
            m.price_per_unit,
            COALESCE(NULLIF(m.producer_pseudo_hash, ''), '__unhashed_producer__') AS p_hash,
            COALESCE(NULLIF(m.buyer_pseudo_hash, ''), '__unhashed_buyer__') AS b_hash
        FROM public.market_prices_anonymized m
        WHERE m.transaction_date >= (CURRENT_DATE - v_days)
          AND m.transaction_date <= (CURRENT_DATE - v_lag_days)
          AND (v_crop IS NULL OR LOWER(m.crop_type) = LOWER(v_crop))
          AND (v_loc IS NULL OR LOWER(m.commune) = LOWER(v_loc) OR LOWER(m.region) = LOWER(v_loc))
    ),
    per_producer_day AS (
        SELECT
            bf.transaction_date,
            bf.crop_type,
            bf.unit,
            bf.p_hash,
            AVG(bf.price_per_unit) AS producer_avg_price
        FROM base_filtered bf
        GROUP BY bf.transaction_date, bf.crop_type, bf.unit, bf.p_hash
    ),
    buyers_day AS (
        SELECT
            bf.transaction_date,
            bf.crop_type,
            bf.unit,
            COUNT(DISTINCT bf.b_hash) AS distinct_buyers
        FROM base_filtered bf
        GROUP BY bf.transaction_date, bf.crop_type, bf.unit
    )
    SELECT
        pp.transaction_date AS bucket_date,
        pp.crop_type,
        pp.unit,
        ROUND(AVG(pp.producer_avg_price) / 10.0) * 10 AS avg_price,
        ROUND((
            CASE WHEN COUNT(*) < 10
                 THEN percentile_cont(0.25) WITHIN GROUP (ORDER BY pp.producer_avg_price)
                 ELSE MIN(pp.producer_avg_price)
            END
        )::NUMERIC / 10.0) * 10 AS min_price,
        ROUND((
            CASE WHEN COUNT(*) < 10
                 THEN percentile_cont(0.75) WITHIN GROUP (ORDER BY pp.producer_avg_price)
                 ELSE MAX(pp.producer_avg_price)
            END
        )::NUMERIC / 10.0) * 10 AS max_price,
        COUNT(*)::BIGINT AS independent_producers
    FROM per_producer_day pp
    JOIN buyers_day bd
      ON bd.transaction_date = pp.transaction_date
     AND bd.crop_type = pp.crop_type
     AND bd.unit = pp.unit
    WHERE bd.distinct_buyers >= 2
    GROUP BY pp.transaction_date, pp.crop_type, pp.unit
    HAVING COUNT(*) >= 5
    ORDER BY pp.transaction_date ASC, pp.crop_type ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_collaborative_market_metrics(TEXT, TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_collaborative_market_metrics(TEXT, TEXT, INT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_collaborative_price_history(TEXT, TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_collaborative_price_history(TEXT, TEXT, INT) TO anon, authenticated;

COMMIT;

-- ==============================================================================
-- CLASIFICACIÓN DE REVERSIÓN (H-03): MIGRACIÓN FORWARD-ONLY
--   Agrega triggers de moderación, columnas/RPCs de pagos Transbank e
--   infraestructura HMAC/FNE sobre public.*. En caso de incidente, restaurar
--   snapshot PITR previo o aplicar forward-fix específico.
-- ==============================================================================


