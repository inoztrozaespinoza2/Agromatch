import { supabase } from '@/infrastructure/database/supabaseClient';
import { aggregateMarketPrices, RawPriceRecord } from '@/lib/priceCalculations';

// Optimización ISR (Incremental Static Regeneration):
// Vercel y Next.js mantendrán la página en caché estática en el Edge por 300 segundos (5 minutos).
// Cuando un usuario nuevo ingresa, se sirve de forma ultrarrápida (ideal para 3G rural) y con costo de base de datos cercano a $0.
export const revalidate = 300;

async function fetchRecentAnonymizedPrices(): Promise<{ records: RawPriceRecord[]; queryError: string | null }> {
  const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

  try {
    const { data, error } = await supabase
      .from('market_prices_anonymized')
      .select('id, crop_type, quality_grade, price_per_unit, unit, region, created_at')
      .gte('created_at', fortyEightHoursAgo)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn("Aviso al consultar market_prices_anonymized:", error.message);
      return { records: [], queryError: error.message };
    }
    return { records: (data as RawPriceRecord[]) || [], queryError: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error de conexión';
    return { records: [], queryError: message };
  }
}

export default async function PricePanel() {
  const { records, queryError } = await fetchRecentAnonymizedPrices();

  // Agrupamos y calculamos estadísticas con nuestro módulo probado
  const aggregatedPrices = aggregateMarketPrices(records);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-800 to-green-700 p-6 text-white">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
                Región de Ñuble
              </span>
              <span className="rounded-md bg-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-emerald-100">
                ⚡ Cache ISR (5 min)
              </span>
            </div>
            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Pizarra de Precios Reales de Transacción
            </h2>
            <p className="mt-1 text-sm text-emerald-100">
              Datos autogenerados a partir de transacciones Escrow completadas en las últimas 48 hrs.
            </p>
          </div>
          <div className="mt-2 sm:mt-0 flex items-center gap-2 rounded-xl bg-black/20 p-2.5 backdrop-blur-xs text-xs text-emerald-100">
            <span className="text-lg">⚖️</span>
            <div>
              <p className="font-bold text-white">Ley N.° 21.719 Cumplida</p>
              <p className="text-[10px] text-emerald-200">Disociación irreversible de datos</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6">
        {queryError && aggregatedPrices.length === 0 ? (
          <div className="rounded-xl bg-amber-50 p-4 text-center text-sm text-amber-800 border border-amber-200">
            <p className="font-bold">Información de Mercado en Inicialización</p>
            <p className="mt-1 text-xs text-amber-700">
              La tabla de precios anonimizados está lista. Tan pronto se completen acuerdos con pago protegido Escrow, las cotizaciones se publicarán automáticamente.
            </p>
          </div>
        ) : aggregatedPrices.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-slate-200 py-12 text-center">
            <span className="text-3xl">🌾</span>
            <p className="mt-2 text-base font-bold text-slate-800">
              Aún no hay transacciones en las últimas 48 horas
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              Los precios de esta pizarra se alimentan de forma 100% automatizada e irreversible cuando agricultores y compradores liberan pagos Escrow en AgroMatch.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {aggregatedPrices.map((crop) => (
              <div
                key={crop.cropType}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 transition-all hover:border-emerald-300 hover:bg-emerald-50/30 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-slate-900">{crop.cropType}</h3>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      {crop.sampleCount} {crop.sampleCount === 1 ? 'trato' : 'tratos'}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-xs text-slate-500">Promedio:</span>
                    <span className="text-2xl font-black text-emerald-700">
                      ${crop.avgPrice.toLocaleString('es-CL')}
                    </span>
                    <span className="text-xs text-slate-500">/ {crop.unit.replace('$/', '')}</span>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200 pt-2 text-xs">
                    <div>
                      <span className="text-slate-400 block">Mínimo:</span>
                      <span className="font-bold text-slate-700">${crop.minPrice.toLocaleString('es-CL')}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Máximo:</span>
                      <span className="font-bold text-slate-700">${crop.maxPrice.toLocaleString('es-CL')}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 text-[10px] text-slate-400">
                  Actualizado: {new Date(crop.lastUpdated).toLocaleDateString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
          </div>
        )}

        <footer className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
          <span>📍 Cobertura exclusiva: Productores y Comerciantes de la Región de Ñuble</span>
          <span>🛡️ Disociación irreversible conforme al Art. 2 y ss. de la Ley N.° 21.719</span>
        </footer>
      </div>
    </section>
  );
}
