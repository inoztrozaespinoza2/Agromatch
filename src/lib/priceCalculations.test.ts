import { describe, it, expect } from 'vitest';
import { aggregateMarketPrices, RawPriceRecord } from './priceCalculations';

describe('aggregateMarketPrices', () => {
  it('devuelve arreglo vacío para entradas vacías o inválidas', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(aggregateMarketPrices([] as any)).toEqual([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(aggregateMarketPrices(null as any)).toEqual([]);
  });

  it('calcula min, max, avg y conteo de muestras correctamente', () => {
    const records: RawPriceRecord[] = [
      { crop_type: 'Tomate', price_per_unit: 800, created_at: '2026-10-20T10:00:00Z' },
      { crop_type: 'Tomate', price_per_unit: 1000, created_at: '2026-10-21T10:00:00Z' },
      { crop_type: 'Tomate', price_per_unit: 900, created_at: '2026-10-22T08:00:00Z' },
      { crop_type: 'Papa', price_per_unit: 600, created_at: '2026-10-21T12:00:00Z' },
      { crop_type: 'Papa', price_per_unit: 700, created_at: '2026-10-22T09:00:00Z' },
    ];

    const result = aggregateMarketPrices(records);

    expect(result).toHaveLength(2);

    // Orden alfabético: Papa primero, Tomate segundo
    const papa = result[0];
    expect(papa.cropType).toBe('Papa');
    expect(papa.minPrice).toBe(600);
    expect(papa.maxPrice).toBe(700);
    expect(papa.avgPrice).toBe(650);
    expect(papa.sampleCount).toBe(2);
    expect(papa.unit).toBe('$/kg');

    const tomate = result[1];
    expect(tomate.cropType).toBe('Tomate');
    expect(tomate.minPrice).toBe(800);
    expect(tomate.maxPrice).toBe(1000);
    expect(tomate.avgPrice).toBe(900);
    expect(tomate.sampleCount).toBe(3);
    expect(tomate.lastUpdated).toBe('2026-10-22T08:00:00Z');
  });

  it('descarta registros corruptos, negativos o sin cultivo', () => {
    const records: RawPriceRecord[] = [
      { crop_type: '', price_per_unit: 500 },
      { crop_type: 'Lechuga', price_per_unit: -100 },
      { crop_type: 'Lechuga', price_per_unit: NaN },
      { crop_type: 'Lechuga', price_per_unit: 450 },
    ];

    const result = aggregateMarketPrices(records);
    expect(result).toHaveLength(1);
    expect(result[0].cropType).toBe('Lechuga');
    expect(result[0].avgPrice).toBe(450);
    expect(result[0].sampleCount).toBe(1);
  });
});
