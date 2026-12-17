"use client";

import { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { CollaborativeBoardPayload } from '@/lib/collaborativePriceService';

interface CollaborativePriceBoardProps {
  initialData: CollaborativeBoardPayload;
}

const PERIOD_OPTIONS = [
  { label: '14D', days: 14 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: '1A', days: 365 },
] as const;

const NUBLE_LOCATIONS = [
  'Todas',
  'Ñuble',
  'Chillán',
  'San Carlos',
  'Bulnes',
  'Coelemu',
  'Quillón',
  'Yungay',
  'San Nicolás',
];

export default function CollaborativePriceBoard({ initialData }: CollaborativePriceBoardProps) {
  const [data, setData] = useState<CollaborativeBoardPayload>(initialData);
  const [selectedCrop, setSelectedCrop] = useState<string>(initialData.filters.crop || 'Todos');
  const [selectedLocation, setSelectedLocation] = useState<string>(
    initialData.filters.location || 'Todas'
  );
  const [selectedDays, setSelectedDays] = useState<number>(initialData.filters.days || 30);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Lista de productos conocidos a partir de los resultados iniciales y actuales
  const knownCrops = useMemo(() => {
    const set = new Set<string>();
    for (const m of initialData.metrics) set.add(m.cropType);
    for (const m of data.metrics) set.add(m.cropType);
    return ['Todos', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))];
  }, [initialData.metrics, data.metrics]);

  const applyFilters = async (nextCrop: string, nextLocation: string, nextDays: number) => {
    setSelectedCrop(nextCrop);
    setSelectedLocation(nextLocation);
    setSelectedDays(nextDays);
    setIsLoading(true);

    try {
      const params = new URLSearchParams();
      if (nextCrop && nextCrop !== 'Todos') params.set('crop', nextCrop);
      if (nextLocation && nextLocation !== 'Todas') params.set('location', nextLocation);
      params.set('days', String(nextDays));

      const res = await fetch(`/api/market-prices/collaborative?${params.toString()}`);
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Respuesta no JSON del servidor');
      }
      const json = (await res.json()) as CollaborativeBoardPayload;
      setData(json);
    } catch {
      setData((prev) => ({
        ...prev,
        error: 'No fue posible actualizar los filtros de la pizarra colaborativa.',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  // Serie formateada para Recharts (solo precios comunitarios, nunca mezclada con ODEPA)
  const chartSeries = useMemo(() => {
    if (data.history.length === 0) return [];
    const targetCrop =
      selectedCrop !== 'Todos'
        ? selectedCrop
        : data.metrics[0]?.cropType || data.history[0]?.cropType;

    return data.history
      .filter((point) => !targetCrop || point.cropType === targetCrop)
      .map((point) => {
        const parts = point.date.split('-');
        return {
          ...point,
          labelDate: parts.length === 3 ? `${parts[2]}/${parts[1]}` : point.date,
        };
      });
  }, [data.history, data.metrics, selectedCrop]);

  const hasActiveFilter = selectedCrop !== 'Todos' || selectedLocation !== 'Todas';

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
      {/* CABECERA PRINCIPAL: PIZARRA COMUNITARIA */}
      <div className="border-b border-emerald-100 bg-gradient-to-r from-emerald-800 to-green-700 p-6 text-white">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-white/20 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
                Observatorio Estadístico · Región de Ñuble
              </span>
              <span className="rounded-md bg-emerald-500/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-100">
                k ≥ {data.metadata.minIndependentProducers} productores · Rezago ≥ {data.metadata.historicalLagDays} días
              </span>
            </div>
            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Observatorio Referencial de Precios Históricos
            </h2>
            <p className="mt-1 text-sm text-emerald-100">
              Indicadores históricos agregados y disociados (1 voto estadístico por productor, peso máx. ≤ 20 % según criterio FNE DL N.° 211).
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-black/20 p-3 text-xs text-emerald-100 backdrop-blur-xs">
            <span className="text-lg">🛡️</span>
            <div>
              <p className="font-bold text-white">DL 211 · Ley 19.628 / 21.719</p>
              <p className="text-[10px] text-emerald-200">
                HMAC rotativo · Redondeo ${data.metadata.roundingStepClp} CLP · No bolsa CMF
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-2.5 text-[11px] leading-relaxed text-emerald-900">
        ℹ️ <strong>Aviso regulatorio:</strong> {data.metadata.legalDisclaimer}
      </div>

      <div className="p-6">
        {/* CONTROLES DE FILTRO */}
        <div className="mb-6 flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="collab-crop-filter"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500"
              >
                Producto
              </label>
              <select
                id="collab-crop-filter"
                value={selectedCrop}
                disabled={isLoading}
                onChange={(e) => applyFilters(e.target.value, selectedLocation, selectedDays)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-emerald-600 disabled:opacity-60"
              >
                {knownCrops.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="collab-location-filter"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500"
              >
                Ubicación
              </label>
              <select
                id="collab-location-filter"
                value={selectedLocation}
                disabled={isLoading}
                onChange={(e) => applyFilters(selectedCrop, e.target.value, selectedDays)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-emerald-600 disabled:opacity-60"
              >
                {NUBLE_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc === 'Todas' ? 'Todas (Región de Ñuble)' : loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-400">Período:</span>
            <div className="flex gap-1.5">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  disabled={isLoading}
                  onClick={() => applyFilters(selectedCrop, selectedLocation, opt.days)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-60 ${
                    selectedDays === opt.days
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ESTADOS DE CARGA, MIGRACIÓN PENDIENTE, ERROR, DATOS INSUFICIENTES O VACÍO */}
        {isLoading ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
            <span className="animate-pulse text-sm font-bold text-slate-500">
              Calculando estadísticas protegidas...
            </span>
          </div>
        ) : data.migrationPending ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center text-sm text-amber-900">
            <p className="font-bold">Pizarra Colaborativa Preparada (Pendiente de Migración SQL)</p>
            <p className="mt-1 text-xs text-amber-800">
              {data.error}
            </p>
          </div>
        ) : data.error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-800">
            <p className="font-bold">Error al consultar la Pizarra Colaborativa</p>
            <p className="mt-1 text-xs text-red-700">{data.error}</p>
          </div>
        ) : data.metrics.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
            <span className="text-3xl">{hasActiveFilter ? '🔒' : '🌾'}</span>
            <p className="mt-2 text-base font-bold text-slate-800">
              {hasActiveFilter
                ? 'Información insuficiente para mostrar un promedio representativo'
                : `Aún no hay suficientes transacciones en los últimos ${selectedDays} días`}
            </p>
            <p className="mx-auto mt-1 max-w-lg text-xs text-slate-500">
              {hasActiveFilter
                ? `Para proteger la libre competencia (DL N.° 211) y la privacidad comercial (Ley N.° 19.628 / 21.719), se suprimen los grupos con menos de ${data.metadata.minIndependentProducers} productores independientes o con transacciones dentro de los últimos ${data.metadata.historicalLagDays} días.`
                : `Los promedios históricos se publican automáticamente con rezago de ${data.metadata.historicalLagDays} días cuando al menos ${data.metadata.minIndependentProducers} productores independientes completan ventas con consentimiento voluntario.`}
            </p>
          </div>
        ) : (
          <>
            {/* TARJETAS DE PRECIOS COMUNITARIOS */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.metrics.map((crop) => (
                <div
                  key={`${crop.cropType}-${crop.unit}-${crop.locationName}`}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 transition-all hover:border-emerald-300 hover:bg-emerald-50/30 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-black text-slate-900">{crop.cropType}</h3>
                        <p className="text-[11px] font-semibold text-slate-500">
                          {crop.scope} · {crop.locationName}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        {crop.independentProducers} productores
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-xs text-slate-500">Promedio:</span>
                      <span className="text-2xl font-black text-emerald-700">
                        ${(crop.avgPrice ?? 0).toLocaleString('es-CL')}
                      </span>
                      <span className="text-xs text-slate-500">/ {crop.unit.replace('$/', '')}</span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-2 text-xs">
                      <div>
                        <span className="block text-slate-400">
                          {crop.rangeType === 'iqr' ? 'Percentil 25 (P25):' : 'Mínimo:'}
                        </span>
                        <span className="font-bold text-slate-700">
                          ${(crop.minPrice ?? 0).toLocaleString('es-CL')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">
                          {crop.rangeType === 'iqr' ? 'Percentil 75 (P75):' : 'Máximo:'}
                        </span>
                        <span className="font-bold text-slate-700">
                          ${(crop.maxPrice ?? 0).toLocaleString('es-CL')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 text-[10px] text-slate-400">
                    Actualizado: {crop.lastUpdated}
                  </div>
                </div>
              ))}
            </div>

            {/* EVOLUCIÓN HISTÓRICA COMUNITARIA (RECHARTS) */}
            {chartSeries.length > 1 && (
              <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      Evolución Histórica Comunitaria — {chartSeries[0].cropType} ({chartSeries[0].unit})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Solo se grafican fechas que cumplen k ≥ {data.metadata.minIndependentProducers} productores independientes.
                    </p>
                  </div>
                  <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    Serie Exclusiva AgroMatch
                  </span>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartSeries} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="labelDate"
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={['dataMin - 20', 'dataMax + 20']}
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val) => `$${val}`}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '8px',
                          border: 'none',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                        }}
                        formatter={(value) => [`$${Number(value ?? 0).toLocaleString('es-CL')}`, 'Promedio Comunitario']}
                      />
                      <Line
                        type="monotone"
                        dataKey="avgPrice"
                        stroke="#059669"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#059669', strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 6, fill: '#059669', stroke: '#fff', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </>
        )}

        <footer className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400 sm:flex-row">
          <span>📍 Fuente: {data.metadata.source}</span>
          <span>🛡️ {data.metadata.privacyStandard}</span>
        </footer>
      </div>
    </section>
  );
}
