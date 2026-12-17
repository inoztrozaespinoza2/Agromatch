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
