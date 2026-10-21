import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { upsert, from, createClient } = vi.hoisted(() => {
  const upsert = vi.fn();
  const from = vi.fn(() => ({ upsert }));
  const createClient = vi.fn(() => ({ from }));
  return { upsert, from, createClient };
});

vi.mock('@supabase/supabase-js', () => ({ createClient }));

import { GET } from './route';

const SECRET = 'un-secreto-de-prueba-suficientemente-largo';

function req(authorization?: string) {
  return new Request('http://localhost/api/sync-market', {
    headers: authorization ? { authorization } : {},
  });
}

const validRecord = {
  Producto: 'Papa', Variedad: 'Asterix', Calidad: 'Primera', Mercado: 'Lo Valledor',
  'Región': 'Metropolitana', 'Precio Minimo': 580, 'Precio Maximo': 640,
  'Precio Promedio': '610,5', Unidad: '$/kg', Fecha: '2026-09-08',
};

function mockOdepa(body: unknown, ok = true, status = 200) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, status, json: async () => body }));
}

beforeEach(() => {
  vi.stubEnv('CRON_SECRET', SECRET);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role-de-prueba');
  vi.stubEnv('ODEPA_RESOURCE_ID', 'recurso-real');
  upsert.mockResolvedValue({ error: null });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('/api/sync-market: autorizacion', () => {
  it('responde 503 si CRON_SECRET no esta configurado y no crea el cliente admin', async () => {
    vi.stubEnv('CRON_SECRET', '');
    const res = await GET(req(`Bearer ${SECRET}`));
    expect(res.status).toBe(503);
    expect(createClient).not.toHaveBeenCalled();
  });

  it('responde 503 si CRON_SECRET es demasiado corto', async () => {
    vi.stubEnv('CRON_SECRET', 'corto');
    const res = await GET(req('Bearer corto'));
    expect(res.status).toBe(503);
    expect(createClient).not.toHaveBeenCalled();
  });

  it('responde 401 sin cabecera Authorization', async () => {
    const res = await GET(req());
    expect(res.status).toBe(401);
    expect(createClient).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it('responde 401 con secreto incorrecto o esquema distinto de Bearer', async () => {
    for (const header of ['Bearer otro-secreto-incorrecto-123', SECRET, `Basic ${SECRET}`, 'Bearer ']) {
      const res = await GET(req(header));
      expect(res.status).toBe(401);
    }
    expect(createClient).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it('no filtra el secreto ni detalles en las respuestas de error', async () => {
    const res = await GET(req('Bearer incorrecto'));
    expect(JSON.stringify(await res.json())).not.toContain(SECRET);
  });
});

describe('/api/sync-market: mock de ODEPA', () => {
  beforeEach(() => vi.stubEnv('ODEPA_RESOURCE_ID', ''));

  it('en produccion no escribe datos simulados aunque se pida ALLOW_MOCK_SYNC', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_MOCK_SYNC', 'true');
    const res = await GET(req(`Bearer ${SECRET}`));
    expect(res.status).toBe(503);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('fuera de produccion tampoco escribe sin ALLOW_MOCK_SYNC=true', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const res = await GET(req(`Bearer ${SECRET}`));
    expect(res.status).toBe(503);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('con mock id "mock_id_por_ahora" tambien queda bloqueado por defecto', async () => {
    vi.stubEnv('ODEPA_RESOURCE_ID', 'mock_id_por_ahora');
    vi.stubEnv('NODE_ENV', 'production');
    const res = await GET(req(`Bearer ${SECRET}`));
    expect(res.status).toBe(503);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('solo en desarrollo y con ALLOW_MOCK_SYNC=true escribe los 3 registros simulados', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('ALLOW_MOCK_SYNC', 'true');
    const res = await GET(req(`Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect((await res.json()).processed).toBe(3);
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0][0]).toHaveLength(3);
  });
});

describe('/api/sync-market: respuestas de ODEPA', () => {
  const auth = () => req(`Bearer ${SECRET}`);

  it('sincroniza registros validos y normaliza la coma decimal', async () => {
    mockOdepa({ success: true, result: { records: [validRecord] } });
    const res = await GET(auth());
    expect(res.status).toBe(200);
    expect(upsert).toHaveBeenCalledTimes(1);
    const rows = upsert.mock.calls[0][0];
    expect(rows[0]).toMatchObject({ source: 'ODEPA', product_name: 'Papa', avg_price: 610.5, region: 'Metropolitana', record_date: '2026-09-08' });
    expect(from).toHaveBeenCalledWith('official_market_prices');
  });

  it('consulta ODEPA con timeout, limite y resource_id codificado', async () => {
    vi.stubEnv('ODEPA_RESOURCE_ID', 'a&b=c');
    mockOdepa({ success: true, result: { records: [] } });
    await GET(auth());
    const [url, options] = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(String(url)).toContain('resource_id=a%26b%3Dc');
    expect(String(url)).toContain('limit=100');
    expect(options.signal).toBeDefined();
  });

  it('responde 500 generico si ODEPA devuelve un estado HTTP de error', async () => {
    mockOdepa({}, false, 502);
    const res = await GET(auth());
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('502');
    expect(upsert).not.toHaveBeenCalled();
  });

  it('responde 500 si ODEPA indica success=false', async () => {
    mockOdepa({ success: false });
    expect((await GET(auth())).status).toBe(500);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('responde 500 si records no es un arreglo', async () => {
    mockOdepa({ success: true, result: { records: 'no-es-arreglo' } });
    expect((await GET(auth())).status).toBe(500);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('responde 500 si fetch lanza (timeout o red) sin filtrar el mensaje interno', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('detalle-interno-secreto')));
    const res = await GET(auth());
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('detalle-interno-secreto');
  });

  it('descarta registros invalidos y solo escribe los validos', async () => {
    mockOdepa({
      success: true,
      result: {
        records: [
          validRecord,
          { ...validRecord, 'Precio Promedio': 'abc' },
          { ...validRecord, 'Precio Minimo': -5 },
          { ...validRecord, Fecha: 'ayer' },
          { ...validRecord, Producto: '' },
          null,
        ],
      },
    });
    const res = await GET(auth());
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ processed: 1, discarded: 5 });
    expect(upsert.mock.calls[0][0]).toHaveLength(1);
  });

  it('no llama a upsert si ningun registro es valido', async () => {
    mockOdepa({ success: true, result: { records: [{ foo: 'bar' }] } });
    const res = await GET(auth());
    expect(res.status).toBe(200);
    expect((await res.json()).processed).toBe(0);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('limita a 100 registros aunque ODEPA devuelva mas', async () => {
    mockOdepa({ success: true, result: { records: Array.from({ length: 250 }, () => validRecord) } });
    await GET(auth());
    expect(upsert.mock.calls[0][0]).toHaveLength(100);
  });

  it('responde 500 generico si Supabase devuelve error al escribir', async () => {
    mockOdepa({ success: true, result: { records: [validRecord] } });
    upsert.mockResolvedValue({ error: new Error('relation "x" does not exist') });
    const res = await GET(auth());
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('relation');
  });
});
