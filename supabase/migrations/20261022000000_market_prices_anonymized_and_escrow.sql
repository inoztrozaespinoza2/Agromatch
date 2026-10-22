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
