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
