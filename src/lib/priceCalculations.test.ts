import { describe, it, expect } from 'vitest';
import {
  aggregateMarketPrices,
  buildCollaborativeHistory,
  validateCollaborativeFilters,
  roundPriceToStep,
  MIN_INDEPENDENT_PRODUCERS,
  HISTORICAL_LAG_DAYS,
  RawPriceRecord,
} from './priceCalculations';

describe('Observatorio Referencial de Precios Históricos — FNE (DL 211) y Privacidad (Ley 19.628 / 21.719)', () => {
  it('Escenario 1: un productor registra una venta -> suprimido por umbral mínimo (k < 5)', () => {
    const records: RawPriceRecord[] = [
      {
        id: 'tx-1',
        crop_type: 'Tomate',
        price_per_unit: 900,
        producer_pseudo_hash: 'prod-A',
        buyer_pseudo_hash: 'buy-1',
        transaction_date: '2026-11-10',
      },
    ];

    expect(MIN_INDEPENDENT_PRODUCERS).toBe(5);
    expect(HISTORICAL_LAG_DAYS).toBe(7);
    expect(aggregateMarketPrices(records)).toEqual([]);
  });

  it('Escenario 2: un mismo productor registra 10 ventas -> cuenta como 1 productor independiente y se suprime', () => {
    const records: RawPriceRecord[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `tx-${idx}`,
      crop_type: 'Tomate',
      price_per_unit: 850 + idx * 10,
      producer_pseudo_hash: 'prod-A',
      buyer_pseudo_hash: `buy-${idx % 3}`,
      transaction_date: '2026-11-10',
    }));

    expect(aggregateMarketPrices(records)).toEqual([]);

    const withSuppressed = aggregateMarketPrices(records, { includeSuppressed: true });
    expect(withSuppressed).toHaveLength(1);
    expect(withSuppressed[0].independentProducers).toBe(1);
    expect(withSuppressed[0].isSuppressed).toBe(true);
    expect(withSuppressed[0].avgPrice).toBeNull();
  });

  it('Escenario 3: diez productores registran una venta cada uno -> publica promedio y extremos min/max (k >= 10)', () => {
    const records: RawPriceRecord[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `tx-${idx}`,
      crop_type: 'Papa',
      price_per_unit: 600 + idx * 20, // 600..780 -> promedio exacto 690
      producer_pseudo_hash: `prod-${idx}`,
      buyer_pseudo_hash: `buy-${idx % 4}`,
      commune: 'San Carlos',
      region: 'Ñuble',
      transaction_date: '2026-11-12',
    }));

    const result = aggregateMarketPrices(records);
    expect(result).toHaveLength(1);
    expect(result[0].cropType).toBe('Papa');
    expect(result[0].independentProducers).toBe(10);
    expect(result[0].avgPrice).toBe(690);
    expect(result[0].minPrice).toBe(600);
    expect(result[0].maxPrice).toBe(780);
    expect(result[0].rangeType).toBe('minmax');
    expect(result[0].isSuppressed).toBe(false);
  });

  it('Escenario 4: un productor concentra 10 ventas frente a 4 productores con 1 venta -> 1 voto/productor y rango IQR P25-P75', () => {
    const prodASales: RawPriceRecord[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `tx-a-${idx}`,
      crop_type: 'Lechuga',
      price_per_unit: 500,
      producer_pseudo_hash: 'prod-A',
      buyer_pseudo_hash: 'buy-1',
      transaction_date: '2026-11-11',
    }));

    const otherSales: RawPriceRecord[] = [
      { id: 'tx-b', crop_type: 'Lechuga', price_per_unit: 800, producer_pseudo_hash: 'prod-B', buyer_pseudo_hash: 'buy-2', transaction_date: '2026-11-11' },
      { id: 'tx-c', crop_type: 'Lechuga', price_per_unit: 900, producer_pseudo_hash: 'prod-C', buyer_pseudo_hash: 'buy-3', transaction_date: '2026-11-11' },
      { id: 'tx-d', crop_type: 'Lechuga', price_per_unit: 1000, producer_pseudo_hash: 'prod-D', buyer_pseudo_hash: 'buy-2', transaction_date: '2026-11-11' },
      { id: 'tx-e', crop_type: 'Lechuga', price_per_unit: 1300, producer_pseudo_hash: 'prod-E', buyer_pseudo_hash: 'buy-3', transaction_date: '2026-11-11' },
    ];

    const result = aggregateMarketPrices([...prodASales, ...otherSales]);
    expect(result).toHaveLength(1);
    expect(result[0].independentProducers).toBe(5);
    // 1 voto/productor: [500, 800, 900, 1000, 1300] -> promedio = 900, P25 = 800, P75 = 1000 (oculta extremos 500 y 1300)
    expect(result[0].avgPrice).toBe(900);
    expect(result[0].rangeType).toBe('iqr');
    expect(result[0].minPrice).toBe(800);
    expect(result[0].maxPrice).toBe(1000);
  });

  it('Escenario 5: grupo con menos de 5 productores (3 o 4 productores) -> suprimido por safe harbor FNE', () => {
    const records: RawPriceRecord[] = [
      { id: 'tx-1', crop_type: 'Arándano', price_per_unit: 3200, producer_pseudo_hash: 'prod-1', buyer_pseudo_hash: 'buy-1' },
      { id: 'tx-2', crop_type: 'Arándano', price_per_unit: 3400, producer_pseudo_hash: 'prod-2', buyer_pseudo_hash: 'buy-2' },
      { id: 'tx-3', crop_type: 'Arándano', price_per_unit: 3600, producer_pseudo_hash: 'prod-3', buyer_pseudo_hash: 'buy-1' },
      { id: 'tx-4', crop_type: 'Arándano', price_per_unit: 3800, producer_pseudo_hash: 'prod-4', buyer_pseudo_hash: 'buy-2' },
    ];

    expect(aggregateMarketPrices(records)).toEqual([]);
  });

  it('Escenario 6: redondeo a $10 CLP y rezago histórico de 7 días (DL 211) excluyen transacciones recientes', () => {
    expect(roundPriceToStep(1234)).toBe(1230);
    expect(roundPriceToStep(1236)).toBe(1240);

    const recentAndOld: RawPriceRecord[] = [
      // 5 ventas históricas válidas (>= 7 días antes de 2026-12-12)
      { id: 'h1', crop_type: 'Cebolla', price_per_unit: 400, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1', transaction_date: '2026-12-01' },
      { id: 'h2', crop_type: 'Cebolla', price_per_unit: 450, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2', transaction_date: '2026-12-02' },
      { id: 'h3', crop_type: 'Cebolla', price_per_unit: 500, producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b1', transaction_date: '2026-12-03' },
      { id: 'h4', crop_type: 'Cebolla', price_per_unit: 520, producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b2', transaction_date: '2026-12-04' },
      { id: 'h5', crop_type: 'Cebolla', price_per_unit: 530, producer_pseudo_hash: 'p5', buyer_pseudo_hash: 'b3', transaction_date: '2026-12-05' },
      // 5 ventas recientes (< 7 días) de otro cultivo: deben quedar suprimidas por rezago FNE
      { id: 'r1', crop_type: 'Frutilla', price_per_unit: 2000, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1', transaction_date: '2026-12-10' },
      { id: 'r2', crop_type: 'Frutilla', price_per_unit: 2100, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2', transaction_date: '2026-12-10' },
      { id: 'r3', crop_type: 'Frutilla', price_per_unit: 2200, producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b1', transaction_date: '2026-12-11' },
      { id: 'r4', crop_type: 'Frutilla', price_per_unit: 2300, producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b2', transaction_date: '2026-12-12' },
      { id: 'r5', crop_type: 'Frutilla', price_per_unit: 2400, producer_pseudo_hash: 'p5', buyer_pseudo_hash: 'b3', transaction_date: '2026-12-12' },
    ];

    const res = aggregateMarketPrices(recentAndOld, {
      historicalLagDays: HISTORICAL_LAG_DAYS,
      asOfDate: '2026-12-12',
    });

    expect(res).toHaveLength(1);
    expect(res[0].cropType).toBe('Cebolla');
    expect(res[0].avgPrice).toBe(480);
  });

  it('Escenario 7: combinaciones de fechas y ubicaciones en serie histórica respetan k >= 5 por fecha', () => {
    const records: RawPriceRecord[] = [
      { id: '1', crop_type: 'Tomate', price_per_unit: 800, commune: 'Chillán', producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1', transaction_date: '2026-11-10' },
      { id: '2', crop_type: 'Tomate', price_per_unit: 850, commune: 'Chillán', producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2', transaction_date: '2026-11-10' },
      { id: '3', crop_type: 'Tomate', price_per_unit: 900, commune: 'Chillán', producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b3', transaction_date: '2026-11-10' },
      { id: '4', crop_type: 'Tomate', price_per_unit: 950, commune: 'Chillán', producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b1', transaction_date: '2026-11-10' },
      { id: '5', crop_type: 'Tomate', price_per_unit: 1000, commune: 'Chillán', producer_pseudo_hash: 'p5', buyer_pseudo_hash: 'b2', transaction_date: '2026-11-10' },
      // Fecha 2026-11-11 en Coelemu: solo 2 productores -> debe suprimirse
      { id: '6', crop_type: 'Tomate', price_per_unit: 1200, commune: 'Coelemu', producer_pseudo_hash: 'p6', buyer_pseudo_hash: 'b1', transaction_date: '2026-11-11' },
      { id: '7', crop_type: 'Tomate', price_per_unit: 1300, commune: 'Coelemu', producer_pseudo_hash: 'p7', buyer_pseudo_hash: 'b2', transaction_date: '2026-11-11' },
    ];

    const historyAll = buildCollaborativeHistory(records);
    expect(historyAll).toHaveLength(1);
    expect(historyAll[0].date).toBe('2026-11-10');
    expect(historyAll[0].avgPrice).toBe(900);

    const historyCoelemu = buildCollaborativeHistory(records, { locationFilter: 'Coelemu' });
    expect(historyCoelemu).toEqual([]);
  });

  it('Escenario 8: registros sin hash de productor no inflan el conteo de productores independientes', () => {
    const records: RawPriceRecord[] = Array.from({ length: 6 }, (_, i) => ({
      id: `${i}`,
      crop_type: 'Maíz',
      price_per_unit: 500 + i * 20,
    }));

    expect(aggregateMarketPrices(records)).toEqual([]);
  });

  it('Escenario 9: 5 productores pero un único comprador -> suprimido (requiere >= 2 compradores)', () => {
    const records: RawPriceRecord[] = Array.from({ length: 5 }, (_, i) => ({
      id: `${i}`,
      crop_type: 'Pera',
      price_per_unit: 700 + i * 25,
      producer_pseudo_hash: `p${i}`,
      buyer_pseudo_hash: 'solo-comprador',
    }));

    expect(aggregateMarketPrices(records)).toEqual([]);
  });

  it('Escenario 10: grupos con datos insuficientes devuelven null en precios cuando includeSuppressed=true', () => {
    const records: RawPriceRecord[] = [
      { id: '1', crop_type: 'Ajo', price_per_unit: 2500, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: '2', crop_type: 'Ajo', price_per_unit: 2600, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
    ];

    const res = aggregateMarketPrices(records, { includeSuppressed: true });
    expect(res).toHaveLength(1);
    expect(res[0].isSuppressed).toBe(true);
    expect(res[0].avgPrice).toBeNull();
    expect(res[0].minPrice).toBeNull();
    expect(res[0].maxPrice).toBeNull();
  });

  it('Escenario 11: registros duplicados por ID se deduplican antes de agregar', () => {
    const records: RawPriceRecord[] = [
      { id: 'dup-1', crop_type: 'Manzana', price_per_unit: 600, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'dup-1', crop_type: 'Manzana', price_per_unit: 600, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'ok-2', crop_type: 'Manzana', price_per_unit: 650, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
      { id: 'ok-3', crop_type: 'Manzana', price_per_unit: 700, producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b3' },
      { id: 'ok-4', crop_type: 'Manzana', price_per_unit: 750, producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b1' },
      { id: 'ok-5', crop_type: 'Manzana', price_per_unit: 800, producer_pseudo_hash: 'p5', buyer_pseudo_hash: 'b2' },
    ];

    const res = aggregateMarketPrices(records);
    expect(res).toHaveLength(1);
    expect(res[0].independentProducers).toBe(5);
    expect(res[0].avgPrice).toBe(700);
  });

  it('Escenario 12: descarta nulos/negativos/NaN y separa unidades incompatibles ($/kg vs $/caja)', () => {
    const records: RawPriceRecord[] = [
      { id: 'bad-1', crop_type: '', price_per_unit: 500, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'bad-2', crop_type: 'Tomate', price_per_unit: -100, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'bad-3', crop_type: 'Tomate', price_per_unit: NaN, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
      { id: 'bad-4', crop_type: 'Tomate', price_per_unit: 900, unit: 'unidad_inventada', producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b3' },
      { id: 'kg-1', crop_type: 'Tomate', price_per_unit: 800, unit: '$/kg', producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'kg-2', crop_type: 'Tomate', price_per_unit: 850, unit: 'kg', producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
      { id: 'kg-3', crop_type: 'Tomate', price_per_unit: 900, unit: '$/kg', producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b1' },
      { id: 'kg-4', crop_type: 'Tomate', price_per_unit: 950, unit: '$/kg', producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b2' },
      { id: 'kg-5', crop_type: 'Tomate', price_per_unit: 1000, unit: '$/kg', producer_pseudo_hash: 'p5', buyer_pseudo_hash: 'b1' },
      { id: 'caja-1', crop_type: 'Tomate', price_per_unit: 12000, unit: '$/caja', producer_pseudo_hash: 'p6', buyer_pseudo_hash: 'b2' },
    ];

    const res = aggregateMarketPrices(records);
    expect(res).toHaveLength(1);
    expect(res[0].unit).toBe('$/kg');
    expect(res[0].avgPrice).toBe(900);
  });

  it('Valida y acota filtros de entrada de la API', () => {
    expect(validateCollaborativeFilters({ crop: 'Todos', location: 'Todas', days: '9999' })).toEqual({
      crop: null,
      location: null,
      days: 30,
    });
    expect(validateCollaborativeFilters({ crop: '  Tomate ', location: 'Chillán', days: '90' })).toEqual({
      crop: 'Tomate',
      location: 'Chillán',
      days: 90,
    });
  });
});
