import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from './route';

const rpcMock = vi.fn();
const fromMock = vi.fn();

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    rpc: rpcMock,
    from: fromMock,
  }),
}));

describe('GET /api/market-prices/collaborative', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-test';
  });

  it('consulta exclusivamente funciones RPC agregadas y nunca lee la tabla cruda market_prices_anonymized', async () => {
    rpcMock
      .mockResolvedValueOnce({
        data: [
          {
            crop_type: 'Tomate',
            unit: '$/kg',
            scope: 'Regional',
            location_name: 'Ñuble',
            min_price: 800,
            max_price: 1000,
            avg_price: 900,
            independent_producers: 5,
            last_updated: '2026-11-12',
          },
          // Fila hipotética con menos de 5 productores: defensa en profundidad en servidor la descarta
          {
            crop_type: 'Frutilla',
            unit: '$/kg',
            scope: 'Comunal',
            location_name: 'Coelemu',
            min_price: 2000,
            max_price: 2000,
            avg_price: 2000,
            independent_producers: 4,
            last_updated: '2026-11-12',
          },
        ],
        error: null,
      })
      .mockResolvedValueOnce({
        data: [
          {
            bucket_date: '2026-11-12',
            crop_type: 'Tomate',
            unit: '$/kg',
            avg_price: 900,
            min_price: 800,
            max_price: 1000,
            independent_producers: 5,
          },
        ],
        error: null,
      });

    const req = new Request('http://localhost:3000/api/market-prices/collaborative?crop=Tomate&days=90');
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(fromMock).not.toHaveBeenCalled();
    expect(rpcMock).toHaveBeenCalledWith('get_collaborative_market_metrics', {
      p_crop_type: 'Tomate',
      p_location: null,
      p_days_window: 90,
    });
    expect(body.metrics).toHaveLength(1);
    expect(body.metrics[0].cropType).toBe('Tomate');
    expect(body.history).toHaveLength(1);
  });

  it('acota ventanas temporales inválidas al valor seguro por defecto (30 días)', async () => {
    rpcMock.mockResolvedValue({ data: [], error: null });

    const req = new Request('http://localhost:3000/api/market-prices/collaborative?days=1&location=Todas');
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.filters).toEqual({
      crop: null,
      location: null,
      days: 30,
    });
  });

  it('maneja de forma segura el estado de migración pendiente (PGRST202)', async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find the function public.get_collaborative_market_metrics' },
    });

    const req = new Request('http://localhost:3000/api/market-prices/collaborative');
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.migrationPending).toBe(true);
    expect(body.metrics).toEqual([]);
    expect(body.history).toEqual([]);
  });
});
