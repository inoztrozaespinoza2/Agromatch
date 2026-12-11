import { describe, it, expect } from 'vitest';
import {
  aggregateMarketPrices,
  buildCollaborativeHistory,
  validateCollaborativeFilters,
  roundPriceToStep,
  RawPriceRecord,
} from './priceCalculations';

describe('Pizarra Colaborativa — Privacidad y Agregación por Productor Independiente', () => {
  it('Escenario 1: un productor registra una venta -> suprimido por umbral mínimo (k < 3)', () => {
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

    // Aunque hay 10 ventas y 3 compradores, solo hay 1 productor independiente -> suprimido
    expect(aggregateMarketPrices(records)).toEqual([]);

    const withSuppressed = aggregateMarketPrices(records, { includeSuppressed: true });
    expect(withSuppressed).toHaveLength(1);
    expect(withSuppressed[0].independentProducers).toBe(1);
    expect(withSuppressed[0].isSuppressed).toBe(true);
    expect(withSuppressed[0].avgPrice).toBeNull();
  });

  it('Escenario 3: diez productores registran una venta cada uno -> publica promedio con 10 productores independientes', () => {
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
    expect(result[0].isSuppressed).toBe(false);
  });

  it('Escenario 4: un productor concentra 10 ventas (mayoría del volumen) frente a 2 productores con 1 venta -> peso equitativo (1 voto/productor)', () => {
    const prodASales: RawPriceRecord[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `tx-a-${idx}`,
      crop_type: 'Lechuga',
      price_per_unit: 500, // Prod A vende barato en 10 operaciones
      producer_pseudo_hash: 'prod-A',
      buyer_pseudo_hash: 'buy-1',
      transaction_date: '2026-11-11',
    }));

    const otherSales: RawPriceRecord[] = [
      {
        id: 'tx-b-1',
        crop_type: 'Lechuga',
        price_per_unit: 1000,
        producer_pseudo_hash: 'prod-B',
        buyer_pseudo_hash: 'buy-2',
        transaction_date: '2026-11-11',
      },
      {
        id: 'tx-c-1',
        crop_type: 'Lechuga',
        price_per_unit: 1000,
        producer_pseudo_hash: 'prod-C',
        buyer_pseudo_hash: 'buy-3',
        transaction_date: '2026-11-11',
      },
    ];

    const result = aggregateMarketPrices([...prodASales, ...otherSales]);
    expect(result).toHaveLength(1);
    expect(result[0].independentProducers).toBe(3);
    // Promedio ponderado por transacción sería (5000+2000)/12 = 583.
    // Por productor independiente (1 voto/productor): (500 + 1000 + 1000) / 3 = 833.33 -> redondeado a $830
    expect(result[0].avgPrice).toBe(830);
  });

  it('Escenario 5: grupo con menos productores que el umbral mínimo (2 productores) -> suprimido', () => {
    const records: RawPriceRecord[] = [
      {
        id: 'tx-1',
        crop_type: 'Arándano',
        price_per_unit: 3200,
        producer_pseudo_hash: 'prod-1',
        buyer_pseudo_hash: 'buy-1',
      },
      {
        id: 'tx-2',
        crop_type: 'Arándano',
        price_per_unit: 3400,
        producer_pseudo_hash: 'prod-2',
        buyer_pseudo_hash: 'buy-2',
      },
    ];

    expect(aggregateMarketPrices(records)).toEqual([]);
  });

  it('Escenario 6: redondeo a $10 CLP y supresión mitigan inferencia por diferencias sucesivas', () => {
    expect(roundPriceToStep(1234)).toBe(1230);
    expect(roundPriceToStep(1236)).toBe(1240);

    const base: RawPriceRecord[] = [
      { id: '1', crop_type: 'Cebolla', price_per_unit: 400, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: '2', crop_type: 'Cebolla', price_per_unit: 450, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
      { id: '3', crop_type: 'Cebolla', price_per_unit: 500, producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b1' },
    ];
    const t1 = aggregateMarketPrices(base);
    expect(t1[0].avgPrice).toBe(450);

    // Nueva venta con precio específico 473; el redondeo absorbe precisión exacta
    const withNew = [
      ...base,
      { id: '4', crop_type: 'Cebolla', price_per_unit: 473, producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b3' },
    ];
    const t2 = aggregateMarketPrices(withNew);
    expect(t2[0].avgPrice).toBe(460); // (400+450+500+473)/4 = 455.75 -> 460
  });

  it('Escenario 7: combinaciones de fechas y ubicaciones en serie histórica respetan k >= 3 por fecha', () => {
    const records: RawPriceRecord[] = [
      // Fecha 2026-11-10 en Chillán: 3 productores -> válida
      { id: '1', crop_type: 'Tomate', price_per_unit: 800, commune: 'Chillán', producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1', transaction_date: '2026-11-10' },
      { id: '2', crop_type: 'Tomate', price_per_unit: 900, commune: 'Chillán', producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2', transaction_date: '2026-11-10' },
      { id: '3', crop_type: 'Tomate', price_per_unit: 1000, commune: 'Chillán', producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b3', transaction_date: '2026-11-10' },
      // Fecha 2026-11-11 en Coelemu: solo 2 productores -> debe suprimirse
      { id: '4', crop_type: 'Tomate', price_per_unit: 1200, commune: 'Coelemu', producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b1', transaction_date: '2026-11-11' },
      { id: '5', crop_type: 'Tomate', price_per_unit: 1300, commune: 'Coelemu', producer_pseudo_hash: 'p5', buyer_pseudo_hash: 'b2', transaction_date: '2026-11-11' },
    ];

    const historyAll = buildCollaborativeHistory(records);
    expect(historyAll).toHaveLength(1);
    expect(historyAll[0].date).toBe('2026-11-10');
    expect(historyAll[0].avgPrice).toBe(900);

    const historyCoelemu = buildCollaborativeHistory(records, { locationFilter: 'Coelemu' });
    expect(historyCoelemu).toEqual([]);
  });

  it('Escenario 8: registros sin hash de productor no inflan el conteo de productores independientes', () => {
    const records: RawPriceRecord[] = [
      { id: '1', crop_type: 'Maíz', price_per_unit: 500 },
      { id: '2', crop_type: 'Maíz', price_per_unit: 550 },
      { id: '3', crop_type: 'Maíz', price_per_unit: 600 },
    ];

    expect(aggregateMarketPrices(records)).toEqual([]);
  });

  it('Escenario 9: 3 productores pero un único comprador -> suprimido (requiere >= 2 compradores)', () => {
    const records: RawPriceRecord[] = [
      { id: '1', crop_type: 'Pera', price_per_unit: 700, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'solo-comprador' },
      { id: '2', crop_type: 'Pera', price_per_unit: 750, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'solo-comprador' },
      { id: '3', crop_type: 'Pera', price_per_unit: 800, producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'solo-comprador' },
    ];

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
      { id: 'ok-2', crop_type: 'Manzana', price_per_unit: 700, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
      { id: 'ok-3', crop_type: 'Manzana', price_per_unit: 800, producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b3' },
    ];

    const res = aggregateMarketPrices(records);
    expect(res).toHaveLength(1);
    expect(res[0].independentProducers).toBe(3);
    expect(res[0].avgPrice).toBe(700);
  });

  it('Escenario 12: descarta nulos/negativos/NaN y separa unidades incompatibles ($/kg vs $/caja)', () => {
    const records: RawPriceRecord[] = [
      // Inválidos
      { id: 'bad-1', crop_type: '', price_per_unit: 500, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'bad-2', crop_type: 'Tomate', price_per_unit: -100, producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'bad-3', crop_type: 'Tomate', price_per_unit: NaN, producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
      { id: 'bad-4', crop_type: 'Tomate', price_per_unit: 900, unit: 'unidad_inventada', producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b3' },
      // Grupo $/kg (3 productores)
      { id: 'kg-1', crop_type: 'Tomate', price_per_unit: 800, unit: '$/kg', producer_pseudo_hash: 'p1', buyer_pseudo_hash: 'b1' },
      { id: 'kg-2', crop_type: 'Tomate', price_per_unit: 900, unit: 'kg', producer_pseudo_hash: 'p2', buyer_pseudo_hash: 'b2' },
      { id: 'kg-3', crop_type: 'Tomate', price_per_unit: 1000, unit: '$/kg', producer_pseudo_hash: 'p3', buyer_pseudo_hash: 'b1' },
      // Grupo $/caja (solo 1 productor -> suprimido, nunca mezclado con $/kg)
      { id: 'caja-1', crop_type: 'Tomate', price_per_unit: 12000, unit: '$/caja', producer_pseudo_hash: 'p4', buyer_pseudo_hash: 'b2' },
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
