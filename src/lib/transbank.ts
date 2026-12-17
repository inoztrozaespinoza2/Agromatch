// Cliente nativo REST v1.2 para Transbank Webpay Plus (Sandbox / Integración y Producción).
// - En modo integración (TRANSBANK_ENV !== 'production'), utiliza las credenciales públicas
//   oficiales de Sandbox de Transbank para pruebas controladas.
// - En modo producción (TRANSBANK_ENV === 'production'), exige TRANSBANK_COMMERCE_CODE y
//   TRANSBANK_API_KEY reales por variables de entorno y rechaza las credenciales de prueba.

export type TransbankEnvironment = 'integration' | 'production';

export interface TransbankConfig {
  environment: TransbankEnvironment;
  baseUrl: string;
  commerceCode: string;
  apiKey: string;
  isSandbox: boolean;
}

export interface CheckoutBreakdown {
  quantityKg: number;
  pricePerKg: number;
  subtotalClp: number;
  platformFeeRate: number;
  platformFeeNetClp: number;
  platformFeeIvaClp: number;
  platformFeeTotalClp: number;
  netProducerClp: number;
  totalBuyerClp: number;
}

export interface WebpayCreateRequest {
  buyOrder: string;
  sessionId: string;
  amount: number;
  returnUrl: string;
}

export interface WebpayCreateResponse {
  token: string;
  url: string;
}

export interface WebpayCommitResponse {
  vci?: string;
  amount: number;
  status: string;
  buy_order: string;
  session_id: string;
  card_detail?: {
    card_number?: string;
  };
  accounting_date?: string;
  transaction_date?: string;
  authorization_code?: string;
  payment_type_code?: string;
  response_code: number;
  installments_number?: number;
}

export type TransbankReturnClassification =
  | { kind: 'commit'; tokenWs: string }
  | { kind: 'aborted'; tbkToken: string; buyOrder?: string; sessionId?: string }
  | { kind: 'timeout'; buyOrder?: string; sessionId?: string }
  | { kind: 'invalid' };

// Credenciales públicas oficiales del ambiente de integración (Sandbox) de Transbank Webpay Plus
export const TRANSBANK_INTEGRATION_BASE_URL = 'https://webpay3gint.transbank.cl';
export const TRANSBANK_PRODUCTION_BASE_URL = 'https://webpay3g.transbank.cl';
export const TRANSBANK_SANDBOX_COMMERCE_CODE = '597055555532';
export const TRANSBANK_SANDBOX_API_KEY =
  '579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C';

export const DEFAULT_PLATFORM_FEE_RATE = 0.035; // 3,5 % comisión referencial AgroMatch
export const CHILE_IVA_RATE = 0.19;
export const TRANSBANK_MIN_AMOUNT_CLP = 50;

export function getTransbankConfig(): TransbankConfig {
  const rawEnv = (process.env.TRANSBANK_ENV || 'integration').trim().toLowerCase();
  const environment: TransbankEnvironment =
    rawEnv === 'production' ? 'production' : 'integration';

  if (environment === 'production') {
    const commerceCode = process.env.TRANSBANK_COMMERCE_CODE?.trim() || '';
    const apiKey = process.env.TRANSBANK_API_KEY?.trim() || '';

    if (!commerceCode || !apiKey) {
      throw new Error(
        'Configuración Transbank de producción incompleta: defina TRANSBANK_COMMERCE_CODE y TRANSBANK_API_KEY.'
      );
    }
    if (
      commerceCode === TRANSBANK_SANDBOX_COMMERCE_CODE ||
      apiKey === TRANSBANK_SANDBOX_API_KEY
    ) {
      throw new Error(
        'Seguridad: no se permiten credenciales de Sandbox cuando TRANSBANK_ENV=production.'
      );
    }

    return {
      environment: 'production',
      baseUrl: TRANSBANK_PRODUCTION_BASE_URL,
      commerceCode,
      apiKey,
      isSandbox: false,
    };
  }

  return {
    environment: 'integration',
    baseUrl: TRANSBANK_INTEGRATION_BASE_URL,
    commerceCode: process.env.TRANSBANK_COMMERCE_CODE?.trim() || TRANSBANK_SANDBOX_COMMERCE_CODE,
    apiKey: process.env.TRANSBANK_API_KEY?.trim() || TRANSBANK_SANDBOX_API_KEY,
    isSandbox: true,
  };
}

/**
 * Calcula el desglose financiero transparente en CLP enteros (Transbank exige montos enteros en CLP).
 * La comisión de plataforma (3,5 % + 19 % IVA sobre comisión) se muestra de forma explícita
 * para cumplimiento de transparencia (Ley N.° 19.496 / DS N.° 6/2021).
 */
export function calculateCheckoutBreakdown(
  quantityKg: number,
  pricePerKg: number,
  feeRate = DEFAULT_PLATFORM_FEE_RATE
): CheckoutBreakdown {
  const safeQty = Number.isFinite(quantityKg) && quantityKg > 0 ? quantityKg : 0;
  const safePrice = Number.isFinite(pricePerKg) && pricePerKg > 0 ? pricePerKg : 0;
  const safeFeeRate = Number.isFinite(feeRate) && feeRate >= 0 && feeRate <= 0.2 ? feeRate : DEFAULT_PLATFORM_FEE_RATE;

  const subtotalClp = Math.round(safeQty * safePrice);
  const platformFeeNetClp = Math.round(subtotalClp * safeFeeRate);
  const platformFeeIvaClp = Math.round(platformFeeNetClp * CHILE_IVA_RATE);
  const platformFeeTotalClp = platformFeeNetClp + platformFeeIvaClp;
  const netProducerClp = Math.max(0, subtotalClp - platformFeeTotalClp);

  return {
    quantityKg: safeQty,
    pricePerKg: safePrice,
    subtotalClp,
    platformFeeRate: safeFeeRate,
    platformFeeNetClp,
    platformFeeIvaClp,
    platformFeeTotalClp,
    netProducerClp,
    totalBuyerClp: subtotalClp,
  };
}

/**
 * Genera una orden de compra válida para Webpay Plus (máximo 26 caracteres alfanuméricos/guiones).
 */
export function generateBuyOrder(seed?: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const suffix = (seed || crypto.randomUUID())
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 10)
    .toUpperCase();
  return `AM-${ts}-${suffix}`.slice(0, 26);
}

/**
 * Clasifica los parámetros de retorno de Transbank Webpay Plus según especificación oficial:
 * - Solo `token_ws`: flujo normal (requiere ejecutar commit PUT).
 * - `TBK_TOKEN` sin `token_ws`: compra abortada por el usuario (NO ejecutar commit).
 * - `TBK_ORDEN_COMPRA` sin `token_ws` ni `TBK_TOKEN`: timeout en formulario Webpay.
 */
export function classifyTransbankReturn(params: {
  token_ws?: string | null;
  TBK_TOKEN?: string | null;
  TBK_ORDEN_COMPRA?: string | null;
  TBK_ID_SESION?: string | null;
}): TransbankReturnClassification {
  const tokenWs = params.token_ws?.trim() || '';
  const tbkToken = params.TBK_TOKEN?.trim() || '';
  const buyOrder = params.TBK_ORDEN_COMPRA?.trim() || undefined;
  const sessionId = params.TBK_ID_SESION?.trim() || undefined;

  if (tokenWs && !tbkToken) {
    return { kind: 'commit', tokenWs };
  }
  if (tbkToken) {
    return { kind: 'aborted', tbkToken, buyOrder, sessionId };
  }
  if (buyOrder || sessionId) {
    return { kind: 'timeout', buyOrder, sessionId };
  }
  return { kind: 'invalid' };
}

function buildTransbankHeaders(config: TransbankConfig): Record<string, string> {
  return {
    'Tbk-Api-Key-Id': config.commerceCode,
    'Tbk-Api-Key-Secret': config.apiKey,
    'Content-Type': 'application/json',
  };
}

export async function createWebpayTransaction(
  payload: WebpayCreateRequest,
  fetchImpl: typeof fetch = fetch
): Promise<WebpayCreateResponse & { config: TransbankConfig }> {
  const config = getTransbankConfig();
  const amount = Math.round(payload.amount);

  if (!Number.isFinite(amount) || amount < TRANSBANK_MIN_AMOUNT_CLP) {
    throw new Error(`El monto mínimo para Webpay Plus es de $${TRANSBANK_MIN_AMOUNT_CLP} CLP.`);
  }

  const endpoint = `${config.baseUrl}/rswebpaytransaction/api/webpay/v1.2/transactions`;
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: buildTransbankHeaders(config),
    body: JSON.stringify({
      buy_order: payload.buyOrder.slice(0, 26),
      session_id: payload.sessionId.slice(0, 61),
      amount,
      return_url: payload.returnUrl,
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Transbank rechazó la creación de transacción (HTTP ${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await response.json()) as Partial<WebpayCreateResponse>;
  if (!data.token || !data.url) {
    throw new Error('Respuesta inesperada de Transbank: faltan token o url de formulario.');
  }

  return { token: data.token, url: data.url, config };
}

export async function commitWebpayTransaction(
  tokenWs: string,
  fetchImpl: typeof fetch = fetch
): Promise<WebpayCommitResponse & { environment: TransbankEnvironment }> {
  const config = getTransbankConfig();
  const cleanToken = tokenWs.trim();
  if (!cleanToken) {
    throw new Error('Token Webpay vacío.');
  }

  const endpoint = `${config.baseUrl}/rswebpaytransaction/api/webpay/v1.2/transactions/${encodeURIComponent(cleanToken)}`;
  const response = await fetchImpl(endpoint, {
    method: 'PUT',
    headers: buildTransbankHeaders(config),
    cache: 'no-store',
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Transbank rechazó la confirmación (HTTP ${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await response.json()) as WebpayCommitResponse;
  return { ...data, environment: config.environment };
}

export async function getWebpayTransactionStatus(
  tokenWs: string,
  fetchImpl: typeof fetch = fetch
): Promise<WebpayCommitResponse> {
  const config = getTransbankConfig();
  const endpoint = `${config.baseUrl}/rswebpaytransaction/api/webpay/v1.2/transactions/${encodeURIComponent(tokenWs.trim())}`;
  const response = await fetchImpl(endpoint, {
    method: 'GET',
    headers: buildTransbankHeaders(config),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`No fue posible consultar estado en Transbank (HTTP ${response.status}).`);
  }

  return (await response.json()) as WebpayCommitResponse;
}
