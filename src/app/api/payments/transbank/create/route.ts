import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  applySessionCookies,
  createServiceRoleClient,
  extractBearerToken,
  isValidUuid,
  validateMutationOrigin,
  verifyUserSessionWithRefresh,
} from '@/lib/serverAuth';
import {
  TRANSBANK_MIN_AMOUNT_CLP,
  calculateCheckoutBreakdown,
  createWebpayTransaction,
  generateBuyOrder,
} from '@/lib/transbank';
import { checkRateLimit, extractClientIp } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

function resolvePublicOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // continuar con headers de petición
    }
  }
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  if (forwardedHost) {
    const proto = forwardedProto === 'http' ? 'http' : 'https';
    return `${proto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

function createUserDbClient(accessToken: string) {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

export async function POST(request: NextRequest) {
  const ip = extractClientIp(request);
  const rl = checkRateLimit(`tbk-create:${ip}`, { limit: 10, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Demasiados intentos de pago. Espera un momento e inténtalo nuevamente.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const originCheck = validateMutationOrigin(request, { requireJsonContentType: true });
  if (!originCheck.ok) {
    return NextResponse.json({ ok: false, error: originCheck.error }, { status: originCheck.status });
  }

  const bearerToken = extractBearerToken(request.headers.get('authorization'));
  const accessToken = bearerToken ?? request.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
  const refreshToken = bearerToken ? null : (request.cookies.get(REFRESH_COOKIE_NAME)?.value ?? null);

  const authCheck = await verifyUserSessionWithRefresh(accessToken, refreshToken);
  if (!authCheck.ok) {
    const res = NextResponse.json({ ok: false, error: authCheck.error }, { status: authCheck.status });
    return applySessionCookies(res, authCheck);
  }

  let body: {
    orderId?: unknown;
    productId?: unknown;
    quantityKg?: unknown;
    acceptedTerms?: unknown;
    consentAnonymizedStats?: unknown;
    commune?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  if (body.acceptedTerms !== true) {
    return NextResponse.json(
      { ok: false, error: 'Debes aceptar los Términos de Compra y el aviso de bienes perecibles (DS N.° 6/2021).' },
      { status: 400 }
    );
  }

  const effectiveAccessToken = authCheck.refreshedTokens?.accessToken ?? accessToken;
  const dbClient =
    createServiceRoleClient() ?? (effectiveAccessToken ? createUserDbClient(effectiveAccessToken) : null);

  if (!dbClient) {
    return NextResponse.json(
      { ok: false, error: 'Configuración de base de datos incompleta en el servidor.' },
      { status: 500 }
    );
  }

  const returnUrl = `${resolvePublicOrigin(request)}/api/payments/transbank/return`;
  const sessionId = `AGRO-${authCheck.user.userId.slice(0, 18)}`;

  // ============================================================================
  // MODO A: Pagar una Orden de Venta pendiente ya emitida por el Productor
  // ============================================================================
  if (body.orderId !== undefined && body.orderId !== null && body.orderId !== '') {
    if (!isValidUuid(body.orderId)) {
      return NextResponse.json({ ok: false, error: 'Identificador de orden inválido.' }, { status: 400 });
    }

    const { data: existingOrder, error: orderErr } = await dbClient
      .from('escrow_transactions')
      .select('id, product_id, buyer_id, producer_id, crop_type, quantity_units, price_per_unit, status')
      .eq('id', body.orderId)
      .single();

    if (orderErr || !existingOrder) {
      return NextResponse.json({ ok: false, error: 'La orden de venta no existe.' }, { status: 404 });
    }

    if (existingOrder.buyer_id !== authCheck.user.userId) {
      return NextResponse.json(
        { ok: false, error: 'Solo el comprador destinatario puede pagar esta orden de venta.' },
        { status: 403 }
      );
    }

    if (existingOrder.status !== 'pending') {
      return NextResponse.json(
        { ok: false, error: `Esta orden ya no está pendiente de pago (estado: ${existingOrder.status}).` },
        { status: 409 }
      );
    }

    const qty = Number(existingOrder.quantity_units);
    const unitPrice = Number(existingOrder.price_per_unit);

    if (existingOrder.product_id) {
      const { data: linkedProduct } = await dbClient
        .from('products')
        .select('stock_kg')
        .eq('id', existingOrder.product_id)
        .maybeSingle();

      if (linkedProduct && Number(linkedProduct.stock_kg) < qty) {
        return NextResponse.json(
          {
            ok: false,
            error: `Stock insuficiente en el catálogo del productor (${linkedProduct.stock_kg} kg disponibles).`,
          },
          { status: 409 }
        );
      }
    }

    const breakdown = calculateCheckoutBreakdown(qty, unitPrice);
    if (breakdown.totalBuyerClp < TRANSBANK_MIN_AMOUNT_CLP) {
      return NextResponse.json(
        { ok: false, error: `El monto mínimo para Transbank es de $${TRANSBANK_MIN_AMOUNT_CLP} CLP.` },
        { status: 400 }
      );
    }

    const buyOrder = generateBuyOrder(existingOrder.id);
    let tbk: Awaited<ReturnType<typeof createWebpayTransaction>>;
    try {
      tbk = await createWebpayTransaction({
        buyOrder,
        sessionId,
        amount: breakdown.totalBuyerClp,
        returnUrl,
      });
    } catch (err) {
      console.error('Error iniciando Webpay Plus para orden de venta:', err);
      return NextResponse.json(
        {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'No fue posible conectar con Transbank Webpay en este momento.',
        },
        { status: 502 }
      );
    }

    const { error: attachError } = await dbClient.rpc('attach_transbank_checkout_to_order', {
      p_order_id: existingOrder.id,
      p_payment_provider: tbk.config.isSandbox
        ? 'transbank_webpay_sandbox'
        : 'transbank_webpay_prod',
      p_payment_environment: tbk.config.environment,
      p_buy_order: buyOrder,
      p_payment_token: tbk.token,
      p_platform_fee_rate: breakdown.platformFeeRate,
      p_platform_fee_clp: breakdown.platformFeeNetClp,
      p_platform_fee_iva_clp: breakdown.platformFeeIvaClp,
      p_net_producer_clp: breakdown.netProducerClp,
      p_consent_anonymized_stats: Boolean(body.consentAnonymizedStats),
    });

    if (attachError) {
      console.error('Error asociando pago Webpay a orden existente:', attachError);
      const missingRpc =
        attachError.code === 'PGRST202' ||
        attachError.message?.toLowerCase().includes('could not find the function');
      return NextResponse.json(
        {
          ok: false,
          error: missingRpc
            ? 'Falta aplicar la migración SQL 20261212000001 en Supabase para pagar órdenes de venta.'
            : 'No fue posible preparar el pago de la orden de venta.',
        },
        { status: missingRpc ? 503 : 500 }
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        environment: tbk.config.environment,
        isSandbox: tbk.config.isSandbox,
        orderId: existingOrder.id,
        buyOrder,
        token: tbk.token,
        url: tbk.url,
        breakdown,
      },
      { status: 200 }
    );
    return applySessionCookies(res, authCheck);
  }

  // ============================================================================
  // MODO B: Compra directa desde catálogo o chat (crea nueva orden con precio BD)
  // ============================================================================
  if (!isValidUuid(body.productId)) {
    return NextResponse.json(
      { ok: false, error: 'Debe seleccionar una cosecha o una orden de venta válida para pagar.' },
      { status: 400 }
    );
  }

  const quantityKg =
    typeof body.quantityKg === 'number'
      ? body.quantityKg
      : parseFloat(String(body.quantityKg ?? '').replace(',', '.'));

  if (!Number.isFinite(quantityKg) || quantityKg <= 0 || quantityKg > 1_000_000) {
    return NextResponse.json(
      { ok: false, error: 'La cantidad en kg debe ser un número positivo válido.' },
      { status: 400 }
    );
  }

  const { data: product, error: prodError } = await dbClient
    .from('products')
    .select('id, producer_id, name, price_per_kg, stock_kg')
    .eq('id', body.productId)
    .single();

  if (prodError || !product) {
    return NextResponse.json({ ok: false, error: 'La cosecha seleccionada no existe.' }, { status: 404 });
  }

  if (product.producer_id === authCheck.user.userId) {
    return NextResponse.json(
      { ok: false, error: 'No puedes comprar tu propia cosecha.' },
      { status: 400 }
    );
  }

  const availableStock = Number(product.stock_kg);
  if (!Number.isFinite(availableStock) || quantityKg > availableStock) {
    return NextResponse.json(
      {
        ok: false,
        error: `Stock insuficiente: solo quedan ${availableStock} kg disponibles para esta cosecha.`,
      },
      { status: 409 }
    );
  }

  const authoritativePrice = Number(product.price_per_kg);
  const breakdown = calculateCheckoutBreakdown(quantityKg, authoritativePrice);
  if (breakdown.totalBuyerClp < TRANSBANK_MIN_AMOUNT_CLP) {
    return NextResponse.json(
      { ok: false, error: `El monto total mínimo para Transbank es de $${TRANSBANK_MIN_AMOUNT_CLP} CLP.` },
      { status: 400 }
    );
  }

  const buyOrder = generateBuyOrder(product.id);
  let tbk: Awaited<ReturnType<typeof createWebpayTransaction>>;
  try {
    tbk = await createWebpayTransaction({
      buyOrder,
      sessionId,
      amount: breakdown.totalBuyerClp,
      returnUrl,
    });
  } catch (err) {
    console.error('Error iniciando Webpay Plus:', err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No fue posible conectar con Transbank Webpay en este momento.',
      },
      { status: 502 }
    );
  }

  const safeCommune =
    typeof body.commune === 'string' && body.commune.trim().length > 0
      ? body.commune.trim().slice(0, 60)
      : 'Chillán';

  const { data: orderRow, error: insertError } = await dbClient
    .from('escrow_transactions')
    .insert([
      {
        product_id: product.id,
        buyer_id: authCheck.user.userId,
        producer_id: product.producer_id,
        initiated_by: 'buyer',
        crop_type: String(product.name).trim(),
        quality_grade: 'Primera',
        unit: '$/kg',
        quantity_units: quantityKg,
        price_per_unit: authoritativePrice,
        commune: safeCommune,
        region: 'Ñuble',
        status: 'pending',
        consent_anonymized_stats: Boolean(body.consentAnonymizedStats),
        payment_provider: tbk.config.isSandbox
          ? 'transbank_webpay_sandbox'
          : 'transbank_webpay_prod',
        payment_environment: tbk.config.environment,
        buy_order: buyOrder,
        payment_token: tbk.token,
        payment_status: 'INITIALIZED',
        platform_fee_rate: breakdown.platformFeeRate,
        platform_fee_clp: breakdown.platformFeeNetClp,
        platform_fee_iva_clp: breakdown.platformFeeIvaClp,
        net_producer_clp: breakdown.netProducerClp,
        terms_accepted_at: new Date().toISOString(),
      },
    ])
    .select('id')
    .single();

  if (insertError) {
    console.error('Error registrando orden previa a Webpay:', insertError);
    const missingSchema =
      insertError.code === '42P01' ||
      insertError.code === 'PGRST205' ||
      insertError.code === '42703';

    return NextResponse.json(
      {
        ok: false,
        error: missingSchema
          ? 'Falta aplicar las migraciones SQL de pagos en Supabase antes de registrar la orden.'
          : 'No se pudo registrar la orden de pago en base de datos.',
      },
      { status: missingSchema ? 503 : 500 }
    );
  }

  const res = NextResponse.json(
    {
      ok: true,
      environment: tbk.config.environment,
      isSandbox: tbk.config.isSandbox,
      orderId: orderRow.id,
      buyOrder,
      token: tbk.token,
      url: tbk.url,
      breakdown,
    },
    { status: 200 }
  );

  return applySessionCookies(res, authCheck);
}
