// Utilidad de cálculo, agregación y privacidad para el Observatorio Referencial de Precios Históricos.
// Cumplimiento: Ley N.° 19.628 vigente, adecuación Ley N.° 21.719 (vigencia 15-10-2027 según Ley N.° 21.855),
// DL N.° 211 (guía FNE de intercambio estadístico seguro: k >= 5 productores independientes <= 20 % peso c/u,
// rezago histórico mínimo de 7 días y supresión de extremos exactos con k < 10) y Ley N.° 19.220 (no bolsa).

export const MIN_INDEPENDENT_PRODUCERS = 5;
export const MIN_INDEPENDENT_BUYERS = 2;
export const HISTORICAL_LAG_DAYS = 7;
export const MIN_PRODUCERS_FOR_EXTREMES = 10;
export const PRICE_ROUNDING_STEP = 10;
export const ALLOWED_PERIOD_DAYS = [14, 30, 90, 365] as const;

export type AllowedPeriodDays = (typeof ALLOWED_PERIOD_DAYS)[number];

export interface RawPriceRecord {
  id?: string;
  crop_type: string;
  quality_grade?: string | null;
  price_per_unit: number;
  unit?: string | null;
  commune?: string | null;
  region?: string | null;
  producer_pseudo_hash?: string | null;
  buyer_pseudo_hash?: string | null;
  transaction_date?: string | null;
  created_at?: string | null;
}

export interface AggregatedCropPrice {
  cropType: string;
  unit: string;
  scope: 'Comunal' | 'Regional';
  locationName: string;
  minPrice: number | null;
  maxPrice: number | null;
  avgPrice: number | null;
  independentProducers: number;
  lastUpdated: string;
  isSuppressed: boolean;
  rangeType?: 'iqr' | 'minmax';
  suppressionReason?: string;
}

export interface PriceHistoryPoint {
  date: string;
  cropType: string;
  unit: string;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  independentProducers: number;
}

export interface AggregationOptions {
  minProducers?: number;
  minBuyers?: number;
  historicalLagDays?: number;
  asOfDate?: string;
  includeSuppressed?: boolean;
  locationFilter?: string | null;
  cropFilter?: string | null;
}

function computePercentile(sortedValues: number[], percentile: number): number {
  if (sortedValues.length === 0) return 0;
  if (sortedValues.length === 1) return sortedValues[0];
  const index = (sortedValues.length - 1) * percentile;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sortedValues[lower];
  return sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (index - lower);
}

function isWithinHistoricalLag(dateKey: string, lagDays: number, asOfDate?: string): boolean {
  if (lagDays <= 0) return false;
  const referenceDate = asOfDate ? new Date(`${asOfDate}T00:00:00Z`) : new Date();
  if (Number.isNaN(referenceDate.getTime())) return false;
  const cutoff = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate() - lagDays
    )
  );
  const recordDate = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(recordDate.getTime())) return false;
  return recordDate.getTime() > cutoff.getTime();
}

export interface ValidatedCollaborativeFilters {
  crop: string | null;
  location: string | null;
  days: AllowedPeriodDays;
}

const VALID_UNITS = new Set(['$/kg', '$/unidad', '$/caja', '$/malla', '$/saco', '$/ton']);

/**
 * Redondea un precio al múltiplo de $10 CLP más cercano para mitigar ataques por diferencias.
 */
export function roundPriceToStep(price: number, step = PRICE_ROUNDING_STEP): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  return Math.round(price / step) * step;
}

/**
 * Normaliza la unidad de medida comercial y rechaza formatos incompatibles o vacíos.
 */
export function normalizeUnit(rawUnit?: string | null): string | null {
  if (!rawUnit || typeof rawUnit !== 'string') return '$/kg';
  const cleaned = rawUnit.trim().toLowerCase();
  if (!cleaned) return '$/kg';
  if (cleaned === 'kg' || cleaned === '$/kg' || cleaned === 'clp/kg') return '$/kg';
  if (cleaned === 'caja' || cleaned === '$/caja') return '$/caja';
  if (cleaned === 'malla' || cleaned === '$/malla') return '$/malla';
  if (cleaned === 'saco' || cleaned === '$/saco') return '$/saco';
  if (cleaned === 'unidad' || cleaned === '$/unidad') return '$/unidad';
  if (cleaned === 'ton' || cleaned === 'tonelada' || cleaned === '$/ton') return '$/ton';
  return VALID_UNITS.has(cleaned) ? cleaned : null;
}

/**
 * Normaliza texto de cultivo (Title Case simple) para agrupar consistentemente.
 */
export function normalizeCropName(rawCrop?: string | null): string {
  if (!rawCrop || typeof rawCrop !== 'string') return '';
  const trimmed = rawCrop.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

/**
 * Valida y acota los filtros recibidos desde cliente para evitar combinaciones abusivas o inyecciones.
 */
export function validateCollaborativeFilters(input: {
  crop?: string | null;
  location?: string | null;
  days?: number | string | null;
}): ValidatedCollaborativeFilters {
  const rawCrop = typeof input.crop === 'string' ? input.crop.trim().slice(0, 60) : '';
  const rawLoc = typeof input.location === 'string' ? input.location.trim().slice(0, 60) : '';

  const parsedDays = typeof input.days === 'number' ? input.days : parseInt(String(input.days ?? '30'), 10);
  const days: AllowedPeriodDays = (ALLOWED_PERIOD_DAYS as readonly number[]).includes(parsedDays)
    ? (parsedDays as AllowedPeriodDays)
    : 30;

  return {
    crop: rawCrop && rawCrop.toLowerCase() !== 'todos' ? rawCrop : null,
    location: rawLoc && rawLoc.toLowerCase() !== 'todas' ? rawLoc : null,
    days,
  };
}

function parseValidPrice(raw: unknown): number | null {
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw ?? ''));
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
}

function extractDateKey(record: RawPriceRecord): string {
  const raw = record.transaction_date || record.created_at;
  if (raw && typeof raw === 'string') {
    const isoMatch = raw.match(/^\d{4}-\d{2}-\d{2}/);
    if (isoMatch) return isoMatch[0];
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Agrupa registros disociados usando al PRODUCTOR INDEPENDIENTE como unidad estadística.
 * - Múltiples ventas de un mismo productor se promedian en una sola contribución.
 * - Suprime grupos con menos de `minProducers` (default 3) o `minBuyers` (default 2).
 * - Redondea precios a múltiplos de $10 CLP para mitigar ataques por diferencias.
 */
export function aggregateMarketPrices(
  records: RawPriceRecord[],
  options: AggregationOptions = {}
): AggregatedCropPrice[] {
  if (!Array.isArray(records) || records.length === 0) {
    return [];
  }

  const minProducers = options.minProducers ?? MIN_INDEPENDENT_PRODUCERS;
  const minBuyers = options.minBuyers ?? MIN_INDEPENDENT_BUYERS;
  const historicalLagDays = options.historicalLagDays ?? 0;
  const asOfDate = options.asOfDate;
  const includeSuppressed = options.includeSuppressed ?? false;
  const cropFilter = options.cropFilter?.trim().toLowerCase() || null;
  const locationFilter = options.locationFilter?.trim().toLowerCase() || null;

  const seenIds = new Set<string>();

  // Agrupación por (cropType, unit)
  const groups = new Map<
    string,
    {
      cropType: string;
      unit: string;
      communes: Set<string>;
      regions: Set<string>;
      buyers: Set<string>;
      byProducer: Map<string, number[]>;
      latestDate: string;
    }
  >();

  for (const record of records) {
    if (!record || typeof record !== 'object') continue;

    // Deduplicar por ID si viene informado para evitar distorsión por duplicados
    if (record.id && typeof record.id === 'string') {
      if (seenIds.has(record.id)) continue;
      seenIds.add(record.id);
    }

    const cropType = normalizeCropName(record.crop_type);
    const unit = normalizeUnit(record.unit);
    const price = parseValidPrice(record.price_per_unit);

    if (!cropType || !unit || price === null) {
      continue;
    }

    if (cropFilter && cropType.toLowerCase() !== cropFilter) {
      continue;
    }

    const commune = record.commune?.trim() || 'Chillán';
    const region = record.region?.trim() || 'Ñuble';

    if (
      locationFilter &&
      commune.toLowerCase() !== locationFilter &&
      region.toLowerCase() !== locationFilter
    ) {
      continue;
    }

    const producerKey = record.producer_pseudo_hash?.trim() || '__unhashed_producer__';
    const buyerKey = record.buyer_pseudo_hash?.trim() || '__unhashed_buyer__';
    const dateKey = extractDateKey(record);

    // Rezago histórico FNE (DL N.° 211): excluye transacciones demasiado recientes
    if (isWithinHistoricalLag(dateKey, historicalLagDays, asOfDate)) {
      continue;
    }

    const groupKey = `${cropType.toLowerCase()}::${unit}`;
    let group = groups.get(groupKey);
    if (!group) {
      group = {
        cropType,
        unit,
        communes: new Set(),
        regions: new Set(),
        buyers: new Set(),
        byProducer: new Map(),
        latestDate: dateKey,
      };
      groups.set(groupKey, group);
    }

    group.communes.add(commune);
    group.regions.add(region);
    group.buyers.add(buyerKey);

    if (dateKey > group.latestDate) {
      group.latestDate = dateKey;
    }

    const producerPrices = group.byProducer.get(producerKey);
    if (!producerPrices) {
      group.byProducer.set(producerKey, [price]);
    } else {
      producerPrices.push(price);
    }
  }

  const results: AggregatedCropPrice[] = [];

  for (const group of groups.values()) {
    const independentProducers = group.byProducer.size;
    const independentBuyers = group.buyers.size;
    const meetsPrivacyThreshold =
      independentProducers >= minProducers && independentBuyers >= minBuyers;

    const singleCommune = group.communes.size === 1;
    const singleRegion = group.regions.size === 1;
    const scope: 'Comunal' | 'Regional' = singleCommune ? 'Comunal' : 'Regional';
    const locationName = singleCommune
      ? Array.from(group.communes)[0]
      : singleRegion
        ? Array.from(group.regions)[0]
        : 'Ñuble';

    if (!meetsPrivacyThreshold) {
      if (includeSuppressed) {
        results.push({
          cropType: group.cropType,
          unit: group.unit,
          scope,
          locationName,
          minPrice: null,
          maxPrice: null,
          avgPrice: null,
          independentProducers,
          lastUpdated: group.latestDate,
          isSuppressed: true,
          suppressionReason: `Datos suprimidos por privacidad (requiere mínimo ${minProducers} productores independientes y ${minBuyers} compradores).`,
        });
      }
      continue;
    }

    // 1 contribución estadística por productor independiente (promedio interno del productor)
    const perProducerPrices: number[] = [];
    for (const prices of group.byProducer.values()) {
      const producerMean = prices.reduce((acc, v) => acc + v, 0) / prices.length;
      perProducerPrices.push(producerMean);
    }

    const sortedPrices = [...perProducerPrices].sort((a, b) => a - b);
    const useIqr = independentProducers < MIN_PRODUCERS_FOR_EXTREMES;
    const rawMin = useIqr ? computePercentile(sortedPrices, 0.25) : sortedPrices[0];
    const rawMax = useIqr
      ? computePercentile(sortedPrices, 0.75)
      : sortedPrices[sortedPrices.length - 1];
    const rawAvg = perProducerPrices.reduce((acc, v) => acc + v, 0) / perProducerPrices.length;

    results.push({
      cropType: group.cropType,
      unit: group.unit,
      scope,
      locationName,
      minPrice: roundPriceToStep(rawMin),
      maxPrice: roundPriceToStep(rawMax),
      avgPrice: roundPriceToStep(rawAvg),
      independentProducers,
      lastUpdated: group.latestDate,
      isSuppressed: false,
      rangeType: useIqr ? 'iqr' : 'minmax',
    });
  }

  return results.sort((a, b) => a.cropType.localeCompare(b.cropType, 'es'));
}

/**
 * Construye serie temporal diaria para Recharts aplicando supresión k >= 3 por cada fecha.
 */
export function buildCollaborativeHistory(
  records: RawPriceRecord[],
  options: Omit<AggregationOptions, 'includeSuppressed'> = {}
): PriceHistoryPoint[] {
  if (!Array.isArray(records) || records.length === 0) return [];

  const minProducers = options.minProducers ?? MIN_INDEPENDENT_PRODUCERS;
  const minBuyers = options.minBuyers ?? MIN_INDEPENDENT_BUYERS;
  const historicalLagDays = options.historicalLagDays ?? 0;
  const asOfDate = options.asOfDate;
  const cropFilter = options.cropFilter?.trim().toLowerCase() || null;
  const locationFilter = options.locationFilter?.trim().toLowerCase() || null;

  const seenIds = new Set<string>();
  const buckets = new Map<
    string,
    {
      date: string;
      cropType: string;
      unit: string;
      buyers: Set<string>;
      byProducer: Map<string, number[]>;
    }
  >();

  for (const record of records) {
    if (!record || typeof record !== 'object') continue;
    if (record.id && typeof record.id === 'string') {
      if (seenIds.has(record.id)) continue;
      seenIds.add(record.id);
    }

    const cropType = normalizeCropName(record.crop_type);
    const unit = normalizeUnit(record.unit);
    const price = parseValidPrice(record.price_per_unit);
    if (!cropType || !unit || price === null) continue;

    if (cropFilter && cropType.toLowerCase() !== cropFilter) continue;

    const commune = record.commune?.trim() || 'Chillán';
    const region = record.region?.trim() || 'Ñuble';
    if (
      locationFilter &&
      commune.toLowerCase() !== locationFilter &&
      region.toLowerCase() !== locationFilter
    ) {
      continue;
    }

    const date = extractDateKey(record);
    if (isWithinHistoricalLag(date, historicalLagDays, asOfDate)) {
      continue;
    }
    const producerKey = record.producer_pseudo_hash?.trim() || '__unhashed_producer__';
    const buyerKey = record.buyer_pseudo_hash?.trim() || '__unhashed_buyer__';

    const key = `${date}::${cropType.toLowerCase()}::${unit}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        date,
        cropType,
        unit,
        buyers: new Set(),
        byProducer: new Map(),
      };
      buckets.set(key, bucket);
    }

    bucket.buyers.add(buyerKey);
    const arr = bucket.byProducer.get(producerKey);
    if (!arr) {
      bucket.byProducer.set(producerKey, [price]);
    } else {
      arr.push(price);
    }
  }

  const points: PriceHistoryPoint[] = [];
  for (const bucket of buckets.values()) {
    const independentProducers = bucket.byProducer.size;
    if (independentProducers < minProducers || bucket.buyers.size < minBuyers) {
      continue;
    }

    const perProducerMeans: number[] = [];
    for (const prices of bucket.byProducer.values()) {
      perProducerMeans.push(prices.reduce((a, b) => a + b, 0) / prices.length);
    }

    const sortedMeans = [...perProducerMeans].sort((a, b) => a - b);
    const useIqr = independentProducers < MIN_PRODUCERS_FOR_EXTREMES;
    const rawMin = useIqr ? computePercentile(sortedMeans, 0.25) : sortedMeans[0];
    const rawMax = useIqr
      ? computePercentile(sortedMeans, 0.75)
      : sortedMeans[sortedMeans.length - 1];
    const rawAvg = perProducerMeans.reduce((a, b) => a + b, 0) / perProducerMeans.length;

    points.push({
      date: bucket.date,
      cropType: bucket.cropType,
      unit: bucket.unit,
      avgPrice: roundPriceToStep(rawAvg),
      minPrice: roundPriceToStep(rawMin),
      maxPrice: roundPriceToStep(rawMax),
      independentProducers,
    });
  }

  return points.sort((a, b) => a.date.localeCompare(b.date));
}
