import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  TRANSBANK_INTEGRATION_BASE_URL,
  TRANSBANK_PRODUCTION_BASE_URL,
  TRANSBANK_SANDBOX_API_KEY,
  TRANSBANK_SANDBOX_COMMERCE_CODE,
  calculateCheckoutBreakdown,
  classifyTransbankReturn,
  commitWebpayTransaction,
  createWebpayTransaction,
  generateBuyOrder,
  getTransbankConfig,
} from './transbank';

describe('Cliente Transbank Webpay Plus REST v1.2 (Sandbox & Producción)', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('usa automáticamente ambiente de integración (Sandbox) con credenciales oficiales de prueba', () => {
    vi.stubEnv('TRANSBANK_ENV', 'integration');
    const cfg = getTransbankConfig();
    expect(cfg.environment).toBe('integration');
    expect(cfg.isSandbox).toBe(true);
    expect(cfg.baseUrl).toBe(TRANSBANK_INTEGRATION_BASE_URL);
    expect(cfg.commerceCode).toBe(TRANSBANK_SANDBOX_COMMERCE_CODE);
    expect(cfg.apiKey).toBe(TRANSBANK_SANDBOX_API_KEY);
  });

  it('rechaza operar en producción sin credenciales reales o con credenciales de Sandbox', () => {
    vi.stubEnv('TRANSBANK_ENV', 'production');
    vi.stubEnv('TRANSBANK_COMMERCE_CODE', '');
    vi.stubEnv('TRANSBANK_API_KEY', '');
    expect(() => getTransbankConfig()).toThrow(/producción incompleta/i);

    vi.stubEnv('TRANSBANK_COMMERCE_CODE', TRANSBANK_SANDBOX_COMMERCE_CODE);
    vi.stubEnv('TRANSBANK_API_KEY', TRANSBANK_SANDBOX_API_KEY);
    expect(() => getTransbankConfig()).toThrow(/no se permiten credenciales de Sandbox/i);

    vi.stubEnv('TRANSBANK_COMMERCE_CODE', '597099999999');
    vi.stubEnv('TRANSBANK_API_KEY', 'prod-real-secret-key-xyz');
    const prodCfg = getTransbankConfig();
    expect(prodCfg.environment).toBe('production');
    expect(prodCfg.isSandbox).toBe(false);
    expect(prodCfg.baseUrl).toBe(TRANSBANK_PRODUCTION_BASE_URL);
  });

  it('calcula correctamente el desglose CLP entero (subtotal, comisión 3,5 %, IVA 19 % y neto productor)', () => {
    const b = calculateCheckoutBreakdown(100, 1000);
    expect(b.subtotalClp).toBe(100000);
    expect(b.totalBuyerClp).toBe(100000);
    expect(b.platformFeeNetClp).toBe(3500);
    expect(b.platformFeeIvaClp).toBe(665);
    expect(b.platformFeeTotalClp).toBe(4165);
    expect(b.netProducerClp).toBe(95835);
  });

  it('genera buy_order válido de máximo 26 caracteres', () => {
    const buyOrder = generateBuyOrder('d510c6c6-d385-4461-bcb2-601151208ebc');
    expect(buyOrder.startsWith('AM-')).toBe(true);
    expect(buyOrder.length).toBeLessThanOrEqual(26);
    expect(buyOrder).toMatch(/^[A-Z0-9-]+$/);
  });

  it('clasifica correctamente los 4 escenarios de retorno de Transbank', () => {
    expect(classifyTransbankReturn({ token_ws: 'tok_ok_123' })).toEqual({
      kind: 'commit',
      tokenWs: 'tok_ok_123',
    });

    expect(
      classifyTransbankReturn({
        TBK_TOKEN: 'tok_abort_1',
        TBK_ORDEN_COMPRA: 'AM-123',
        TBK_ID_SESION: 'S-1',
      })
    ).toEqual({
      kind: 'aborted',
      tbkToken: 'tok_abort_1',
      buyOrder: 'AM-123',
      sessionId: 'S-1',
    });

    expect(
      classifyTransbankReturn({
        TBK_ORDEN_COMPRA: 'AM-999',
        TBK_ID_SESION: 'S-2',
      })
    ).toEqual({
      kind: 'timeout',
      buyOrder: 'AM-999',
      sessionId: 'S-2',
    });

    expect(classifyTransbankReturn({})).toEqual({ kind: 'invalid' });
  });

  it('envía cabeceras y payload oficiales REST v1.2 en create y commit', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            token: '01ab23cd45ef',
            url: 'https://webpay3gint.transbank.cl/webpayserver/initTransaction',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'AUTHORIZED',
            response_code: 0,
            amount: 50000,
            buy_order: 'AM-TEST-01',
            session_id: 'AGRO-USER1',
            authorization_code: '1213',
            payment_type_code: 'VN',
            card_detail: { card_number: '6623' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const created = await createWebpayTransaction(
      {
        buyOrder: 'AM-TEST-01',
        sessionId: 'AGRO-USER1',
        amount: 50000,
        returnUrl: 'http://localhost:3000/api/payments/transbank/return',
      },
      fetchMock as unknown as typeof fetch
    );

    expect(created.token).toBe('01ab23cd45ef');
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://webpay3gint.transbank.cl/rswebpaytransaction/api/webpay/v1.2/transactions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Tbk-Api-Key-Id': TRANSBANK_SANDBOX_COMMERCE_CODE,
          'Tbk-Api-Key-Secret': TRANSBANK_SANDBOX_API_KEY,
        }),
      })
    );

    const committed = await commitWebpayTransaction(
      '01ab23cd45ef',
      fetchMock as unknown as typeof fetch
    );
    expect(committed.status).toBe('AUTHORIZED');
    expect(committed.response_code).toBe(0);
    expect(committed.authorization_code).toBe('1213');
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://webpay3gint.transbank.cl/rswebpaytransaction/api/webpay/v1.2/transactions/01ab23cd45ef',
      expect.objectContaining({ method: 'PUT' })
    );
  });
});
