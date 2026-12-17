import { createClient } from '@supabase/supabase-js';
import {
  AggregatedCropPrice,
  HISTORICAL_LAG_DAYS,
  MIN_INDEPENDENT_PRODUCERS,
  MIN_PRODUCERS_FOR_EXTREMES,
  PriceHistoryPoint,
  validateCollaborativeFilters,
} from './priceCalculations';

export interface CollaborativeBoardPayload {
  metrics: AggregatedCropPrice[];
  history: PriceHistoryPoint[];
  filters: {
    crop: string | null;
    location: string | null;
    days: number;
  };
  metadata: {
    source: string;
    privacyStandard: string;
    legalDisclaimer: string;
    minIndependentProducers: number;
    historicalLagDays: number;
    roundingStepClp: number;
    generatedAt: string;
  };
  migrationPending: boolean;
  error: string | null;
}

interface RpcMetricRow {
  crop_type: string;
  unit: string;
  scope: string;
  location_name: string;
  min_price: number | string;
  max_price: number | string;
  avg_price: number | string;
  independent_producers: number | string;
  last_updated: string;
}

interface RpcHistoryRow {
  bucket_date: string;
  crop_type: string;
  unit: string;
  avg_price: number | string;
  min_price: number | string;
  max_price: number | string;
  independent_producers: number | string;
}

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Configuración de Supabase incompleta en el servidor.');
  }
  return createClient(url, anonKey);
}

/**
 * Consulta agregaciones seguras en PostgreSQL (RPC SECURITY DEFINER).
 * Nunca lee filas individuales de market_prices_anonymized.
 */
export async function fetchCollaborativeBoardData(rawFilters?: {
  crop?: string | null;
  location?: string | null;
  days?: number | string | null;
}): Promise<CollaborativeBoardPayload> {
  const filters = validateCollaborativeFilters(rawFilters ?? {});
  const generatedAt = new Date().toISOString();

  const baseMetadata = {
    source: 'Observatorio Referencial de Precios Históricos (transacciones completadas en AgroMatch)',
    privacyStandard:
      'Ley N.° 19.628 · Adecuación Ley N.° 21.719 (vigencia 15-10-2027, Ley N.° 21.855) · Estándar FNE DL N.° 211 (k ≥ 5 productores, rezago 7 días)',
    legalDisclaimer:
      'Información estadística histórica de carácter estrictamente referencial y no vinculante. No constituye Bolsa de Productos regulada por la CMF (Ley N.° 19.220) ni recomendación o fijación de precios (DL N.° 211).',
    minIndependentProducers: MIN_INDEPENDENT_PRODUCERS,
    historicalLagDays: HISTORICAL_LAG_DAYS,
    roundingStepClp: 10,
    generatedAt,
  };

  try {
    const supabase = getServerSupabase();

    const [metricsRes, historyRes] = await Promise.all([
      supabase.rpc('get_collaborative_market_metrics', {
        p_crop_type: filters.crop,
        p_location: filters.location,
        p_days_window: filters.days,
      }),
      supabase.rpc('get_collaborative_price_history', {
        p_crop_type: filters.crop,
        p_location: filters.location,
        p_days_window: filters.days,
      }),
    ]);

    const rpcError = metricsRes.error || historyRes.error;
    if (rpcError) {
      const isMissingRpc =
        rpcError.code === 'PGRST202' ||
        rpcError.message?.toLowerCase().includes('could not find the function');

      return {
        metrics: [],
        history: [],
        filters,
        metadata: baseMetadata,
        migrationPending: Boolean(isMissingRpc),
        error: isMissingRpc
          ? 'La función de agregación colaborativa está preparada localmente y pendiente de aplicación en Supabase.'
          : 'No fue posible consultar las estadísticas comunitarias en este momento.',
      };
    }

    const metrics: AggregatedCropPrice[] = ((metricsRes.data as RpcMetricRow[]) || [])
      .filter((row) => Number(row.independent_producers) >= MIN_INDEPENDENT_PRODUCERS)
      .map((row) => {
        const producersCount = Number(row.independent_producers);
        return {
          cropType: row.crop_type,
          unit: row.unit || '$/kg',
          scope: row.scope === 'Comunal' ? 'Comunal' : 'Regional',
          locationName: row.location_name || 'Ñuble',
          minPrice: Number(row.min_price),
          maxPrice: Number(row.max_price),
          avgPrice: Number(row.avg_price),
          independentProducers: producersCount,
          lastUpdated: row.last_updated,
          isSuppressed: false,
          rangeType: producersCount < MIN_PRODUCERS_FOR_EXTREMES ? 'iqr' : 'minmax',
        };
      });

    const history: PriceHistoryPoint[] = ((historyRes.data as RpcHistoryRow[]) || [])
      .filter((row) => Number(row.independent_producers) >= MIN_INDEPENDENT_PRODUCERS)
      .map((row) => ({
        date: row.bucket_date,
        cropType: row.crop_type,
        unit: row.unit || '$/kg',
        avgPrice: Number(row.avg_price),
        minPrice: Number(row.min_price),
        maxPrice: Number(row.max_price),
        independentProducers: Number(row.independent_producers),
      }));

    return {
      metrics,
      history,
      filters,
      metadata: baseMetadata,
      migrationPending: false,
      error: null,
    };
  } catch {
    return {
      metrics: [],
      history: [],
      filters,
      metadata: baseMetadata,
      migrationPending: false,
      error: 'Error inesperado al obtener los precios comunitarios.',
    };
  }
}
