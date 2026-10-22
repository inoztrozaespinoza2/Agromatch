// Utilidad de cálculo y agregación para la Pizarra de Precios Anonimizada (Ley 21.719)

export interface RawPriceRecord {
  id?: string;
  crop_type: string;
  quality_grade?: string | null;
  price_per_unit: number;
  unit?: string | null;
  region?: string | null;
  created_at?: string;
}

export interface AggregatedCropPrice {
  cropType: string;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  sampleCount: number;
  unit: string;
  lastUpdated: string;
}

/**
 * Agrupa registros anonimizados por tipo de cultivo y calcula estadísticas agregadas.
 * Para proteger la privacidad comercial y evitar distorsiones con pocas muestras,
 * se reporta el conteo de muestras transparentemente.
 */
export function aggregateMarketPrices(records: RawPriceRecord[]): AggregatedCropPrice[] {
  if (!Array.isArray(records) || records.length === 0) {
    return [];
  }

  const grouped = new Map<string, { prices: number[]; unit: string; latestDate: string }>();

  for (const record of records) {
    const crop = record?.crop_type ? record.crop_type.trim() : '';
    const price = typeof record?.price_per_unit === 'number'
      ? record.price_per_unit
      : parseFloat(String(record?.price_per_unit || ''));

    if (!crop || isNaN(price) || price <= 0 || !Number.isFinite(price)) {
      continue;
    }

    const unit = record?.unit ? record.unit.trim() : '$/kg';
    const date = record?.created_at || new Date().toISOString();

    const existing = grouped.get(crop);
    if (!existing) {
      grouped.set(crop, { prices: [price], unit, latestDate: date });
    } else {
      existing.prices.push(price);
      if (new Date(date).getTime() > new Date(existing.latestDate).getTime()) {
        existing.latestDate = date;
      }
    }
  }

  const result: AggregatedCropPrice[] = [];

  for (const [cropType, data] of grouped.entries()) {
    const count = data.prices.length;
    const minPrice = Math.min(...data.prices);
    const maxPrice = Math.max(...data.prices);
    const sum = data.prices.reduce((acc, curr) => acc + curr, 0);
    const avgPrice = Math.round(sum / count);

    result.push({
      cropType,
      minPrice,
      maxPrice,
      avgPrice,
      sampleCount: count,
      unit: data.unit,
      lastUpdated: data.latestDate,
    });
  }

  // Ordenar alfabéticamente por tipo de cultivo
  return result.sort((a, b) => a.cropType.localeCompare(b.cropType, 'es'));
}
