"use client";

import { useState, useEffect , useMemo  } from 'react';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine 
} from 'recharts';

interface MarketData {
  id: string;
  product_name: string;
  variety: string;
  quality: string;
  market: string;
  region: string;
  min_price: number;
  max_price: number;
  avg_price: number;
  unit: string;
  record_date: string;
  date?: string; 
}

export default function MarketPanel() {
  const [period, setPeriod] = useState('7D');
  const [loading, setLoading] = useState(true);
  
  // Estados para los filtros
  const [allData, setAllData] = useState<MarketData[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [products, setProducts] = useState<string[]>([]);
  
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  
  // Datos filtrados que se muestran en el gráfico
  const history = useMemo(() => {
    if (allData.length === 0) return [];

    const filtered = allData.filter(
      d => d.region === selectedRegion && d.product_name === selectedProduct
    );

    return filtered.map(item => {
      const dateParts = item.record_date.split('-');
      return {
        ...item,
        date: `${dateParts[2]}/${dateParts[1]}`
      };
    });
  }, [allData, selectedRegion, selectedProduct])

  // 1. Cargar TODOS los datos al iniciar el componente
  useEffect(() => {
    const fetchMarketData = async () => {
      const { data, error } = await supabase
        .from('official_market_prices')
        .select('*')
        .order('record_date', { ascending: true });
      
      if (data && data.length > 0) {
        setAllData(data);
        
        // Extraer valores únicos para los menús desplegables
        const uniqueRegions = Array.from(new Set(data.map(d => d.region)));
        const uniqueProducts = Array.from(new Set(data.map(d => d.product_name)));
        
        setRegions(uniqueRegions);
        setProducts(uniqueProducts);
        
        // Seleccionar los primeros por defecto
        setSelectedRegion(uniqueRegions[0]);
        setSelectedProduct(uniqueProducts[0]);
      } else if (error) {
        console.error("Error cargando datos:", error);
      }
      setLoading(false);
    };

    fetchMarketData();
  }, []);



  if (loading) {
    return (
      <div className="flex h-100 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="animate-pulse font-bold text-slate-400">Cargando datos oficiales de mercado... 📊</span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 font-sans shadow-sm">
      
      {/* CABECERA CON FILTROS Y TRAZABILIDAD */}
      <div className="mb-6 flex flex-col justify-between gap-6 border-b border-slate-100 pb-6 lg:flex-row lg:items-start">
        
        {/* Filtros Dinámicos */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Región</label>
            <select 
              value={selectedRegion} 
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 font-bold text-slate-800 outline-none focus:border-green-500"
            >
              {regions.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Producto</label>
            <select 
              value={selectedProduct} 
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 font-bold text-slate-800 outline-none focus:border-green-500"
            >
              {products.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        
        {/* Trazabilidad ODEPA */}
        <div className="text-left lg:text-right">
          <p className="tracking-wider text-[10px] font-bold uppercase text-slate-400">Fuente Oficial</p>
          <a href="https://datos.odepa.gob.cl" target="_blank" rel="noreferrer" className="text-sm font-bold text-blue-600 hover:underline">
            ODEPA - Minagri
          </a>
          {history.length > 0 && (
            <p className="mt-0.5 text-xs text-slate-500">Último dato: {history[history.length - 1].date}</p>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="flex h-62.5 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50">
          <p className="text-slate-500 font-medium">No hay registros para {selectedProduct} en la región {selectedRegion}.</p>
        </div>
      ) : (
        <>
          {/* KPI PRINCIPALES */}
          {(() => {
            const currentData = history[history.length - 1];
            const previousData = history.length > 1 ? history[history.length - 2] : currentData;
            
            const diff = currentData.avg_price - previousData.avg_price;
            const perc = previousData.avg_price !== 0 ? (diff / previousData.avg_price) * 100 : 0;
            const isPositive = perc >= 0;

            return (
              <>
                <div className="mb-4">
                  <div className="mb-4 flex items-center gap-2">
                    <h2 className="tracking-wide text-xl font-extrabold uppercase text-slate-800">
                      {currentData.product_name}
                    </h2>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">
                      {currentData.quality} - {currentData.variety}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">
                      {currentData.market}
                    </span>
                  </div>

                  <div className="mb-8 flex items-end gap-6">
                    <div>
                      <p className="mb-1 text-sm font-bold text-slate-500">Precio Promedio</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black text-slate-900">${currentData.avg_price}</span>
                        <span className="text-sm font-bold text-slate-500">/ {currentData.unit.split('/')[1] || 'kg'}</span>
                      </div>
                    </div>
                    
                    <div className={`flex items-center gap-1 rounded-lg px-3 py-1.5 ${isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      <span className="text-lg">{isPositive ? '▲' : '▼'}</span>
                      <span className="font-extrabold">{Math.abs(perc).toFixed(2)}%</span>
                    </div>
                  </div>
                </div>

                {/* CONTROLES DEL GRÁFICO */}
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-700">Evolución de precios</h3>
                  <div className="flex gap-2">
                    {['7D', '1M', '3M', '1A'].map(p => (
                      <button 
                        key={p} 
                        onClick={() => setPeriod(p)}
                        className={`rounded px-3 py-1 text-xs font-bold transition-colors ${period === p ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* GRÁFICO TIPO BOLSA */}
                <div className="h-62.5 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={history} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis 
                        domain={['dataMin - 20', 'dataMax + 20']} 
                        tick={{ fontSize: 12, fill: '#64748b' }} 
                        axisLine={false} 
                        tickLine={false} 
                        tickFormatter={(val) => `$${val}`}
                      />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        formatter={(value: any) => [`$${value}`, 'Promedio']}
                        labelStyle={{ color: '#64748b', fontWeight: 'bold', marginBottom: '4px' }}
                      />
                      <ReferenceLine y={currentData.avg_price} stroke="#cbd5e1" strokeDasharray="3 3" />
                      <Line 
                        type="monotone" 
                        dataKey="avg_price" 
                        stroke="#16a34a" 
                        strokeWidth={3} 
                        dot={{ r: 4, fill: '#16a34a', strokeWidth: 2, stroke: '#fff' }} 
                        activeDot={{ r: 6, fill: '#16a34a', stroke: '#fff', strokeWidth: 2 }} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* DETALLES DIARIOS */}
                <div className="mt-6 grid grid-cols-3 gap-4 rounded-xl bg-slate-50 p-4">
                  <div className="text-center">
                    <p className="tracking-wider text-[11px] font-bold uppercase text-slate-500">Mínimo</p>
                    <p className="mt-1 text-lg font-extrabold text-slate-800">${currentData.min_price}</p>
                  </div>
                  <div className="border-x border-slate-200 text-center">
                    <p className="tracking-wider text-[11px] font-bold uppercase text-slate-500">Promedio</p>
                    <p className="mt-1 text-lg font-extrabold text-blue-600">${currentData.avg_price}</p>
                  </div>
                  <div className="text-center">
                    <p className="tracking-wider text-[11px] font-bold uppercase text-slate-500">Máximo</p>
                    <p className="mt-1 text-lg font-extrabold text-slate-800">${currentData.max_price}</p>
                  </div>
                </div>
              </>
            );
          })()}
        </>
      )}
    </div>
  );
}