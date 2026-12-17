import { NextResponse, type NextRequest } from 'next/server';
import { createServiceRoleClient } from '@/lib/serverAuth';
import { classifyTransbankReturn, commitWebpayTransaction } from '@/lib/transbank';

export const dynamic = 'force-dynamic';

function resolvePublicOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // continuar con headers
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

function buildResultRedirect(
  request: NextRequest,
  params: Record<string, string | number | undefined | null>
): NextResponse {
  const url = new URL('/payment/result', resolvePublicOrigin(request));
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value) !== '') {
      url.searchParams.set(key, String(value));
    }
  }
  return NextResponse.redirect(url, { status: 303 });
}

async function extractReturnParams(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  let token_ws = sp.get('token_ws');
  let TBK_TOKEN = sp.get('TBK_TOKEN');
  let TBK_ORDEN_COMPRA = sp.get('TBK_ORDEN_COMPRA');
  let TBK_ID_SESION = sp.get('TBK_ID_SESION');

  if (request.method === 'POST') {
    try {
      const form = await request.formData();
      token_ws = token_ws || (form.get('token_ws')?.toString() ?? null);
      TBK_TOKEN = TBK_TOKEN || (form.get('TBK_TOKEN')?.toString() ?? null);
      TBK_ORDEN_COMPRA = TBK_ORDEN_COMPRA || (form.get('TBK_ORDEN_COMPRA')?.toString() ?? null);
      TBK_ID_SESION = TBK_ID_SESION || (form.get('TBK_ID_SESION')?.toString() ?? null);
    } catch {
      // Si el cuerpo no es form-data, continuar con query params
    }
  }

  return { token_ws, TBK_TOKEN, TBK_ORDEN_COMPRA, TBK_ID_SESION };
}

async function handleTransbankReturn(request: NextRequest) {
  const rawParams = await extractReturnParams(request);
  const classified = classifyTransbankReturn(rawParams);
  const serviceClient = createServiceRoleClient();

  if (classified.kind === 'invalid') {
    return buildResultRedirect(request, { status: 'invalid' });
  }

  if (classified.kind === 'aborted') {
    if (serviceClient) {
      await serviceClient
        .rpc('cancel_transbank_payment', {
          p_payment_token: classified.tbkToken,
          p_buy_order: classified.buyOrder ?? null,
          p_reason: 'ABORTED',
          p_payload: rawParams,
        })
        .then(() => undefined, () => undefined);
    }
    return buildResultRedirect(request, {
      status: 'aborted',
      buy_order: classified.buyOrder,
    });
  }

  if (classified.kind === 'timeout') {
    if (serviceClient) {
      await serviceClient
        .rpc('cancel_transbank_payment', {
          p_payment_token: null,
          p_buy_order: classified.buyOrder ?? null,
          p_reason: 'TIMEOUT',
          p_payload: rawParams,
        })
        .then(() => undefined, () => undefined);
    }
    return buildResultRedirect(request, {
      status: 'timeout',
      buy_order: classified.buyOrder,
    });
  }

  // Flujo normal con token_ws: verificar idempotencia antes de volver a hacer commit en Transbank
  if (serviceClient) {
    const { data: existing } = await serviceClient
      .from('escrow_transactions')
      .select('id, status, buy_order, payment_status, authorization_code, total_amount, card_last4, payment_type_code, payment_environment')
      .eq('payment_token', classified.tokenWs)
      .maybeSingle();

    if (existing && existing.status !== 'pending') {
      return buildResultRedirect(request, {
        status: existing.payment_status === 'AUTHORIZED' ? 'authorized' : 'rejected',
        buy_order: existing.buy_order,
        auth_code: existing.authorization_code,
        amount: existing.total_amount,
        card_last4: existing.card_last4,
        payment_type: existing.payment_type_code,
        env: existing.payment_environment,
        order_id: existing.id,
      });
    }
  }

  let commitRes: Awaited<ReturnType<typeof commitWebpayTransaction>>;
  try {
    commitRes = await commitWebpayTransaction(classified.tokenWs);
  } catch (err) {
    console.error('Error ejecutando commit en Transbank:', err);
    return buildResultRedirect(request, { status: 'error' });
  }

  const isAuthorized = commitRes.response_code === 0 && commitRes.status === 'AUTHORIZED';
  const cardLast4 = commitRes.card_detail?.card_number?.slice(-4) ?? null;

  if (isAuthorized) {
    let persistedOrderId: string | undefined;
    let dbWarning: string | undefined;

    if (serviceClient) {
      const { data: rpcRow, error: rpcError } = await serviceClient.rpc('confirm_transbank_payment', {
        p_payment_token: classified.tokenWs,
        p_buy_order: commitRes.buy_order,
        p_amount: commitRes.amount,
        p_authorization_code: commitRes.authorization_code ?? '',
        p_card_last4: cardLast4 ?? '',
        p_payment_type_code: commitRes.payment_type_code ?? '',
        p_installments_number: commitRes.installments_number ?? 0,
        p_payload: commitRes,
      });

      if (rpcError) {
        console.error('Error confirmando pago en BD:', rpcError);
        dbWarning = 'sync_pending';
      } else {
        const normalizedRow = Array.isArray(rpcRow) ? rpcRow[0] : rpcRow;
        if (normalizedRow && typeof normalizedRow === 'object' && 'id' in normalizedRow) {
          persistedOrderId = String((normalizedRow as { id: string }).id);
        }
      }
    } else {
      dbWarning = 'service_key_missing';
    }

    return buildResultRedirect(request, {
      status: 'authorized',
      buy_order: commitRes.buy_order,
      auth_code: commitRes.authorization_code,
      amount: commitRes.amount,
      card_last4: cardLast4,
      payment_type: commitRes.payment_type_code,
      env: commitRes.environment,
      order_id: persistedOrderId,
      db_warn: dbWarning,
    });
  }

  // Pago rechazado por el emisor bancario
  if (serviceClient) {
    await serviceClient
      .rpc('cancel_transbank_payment', {
        p_payment_token: classified.tokenWs,
        p_buy_order: commitRes.buy_order,
        p_reason: 'FAILED',
        p_payload: commitRes,
      })
      .then(() => undefined, () => undefined);
  }

  return buildResultRedirect(request, {
    status: 'rejected',
    buy_order: commitRes.buy_order,
    amount: commitRes.amount,
    code: commitRes.response_code,
    env: commitRes.environment,
  });
}

export async function GET(request: NextRequest) {
  return handleTransbankReturn(request);
}

export async function POST(request: NextRequest) {
  return handleTransbankReturn(request);
}
