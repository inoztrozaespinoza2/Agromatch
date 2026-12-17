import { supabase } from '@/infrastructure/database/supabaseClient';
import Sidebar from '@/components/Sidebar';
import ChatWidget from '@/components/ChatWidget';
import Link from 'next/link';
import { Suspense } from 'react';
import MarketPanel from '@/components/MarketPanel';
import PricePanel from '@/components/PricePanel';

// 🔥 IMPORTACIÓN NORMAL (El Wrapper ya se encarga del SSR internamente) 🔥
import MapRadarWrapper from '@/components/MapRadarWrapper'; 

export const dynamic = 'force-dynamic'; 

export default async function HomePage() {
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, description, price_per_kg, stock_kg, image_url, latitude, longitude, created_at')
    .order('created_at', { ascending: false })
    .limit(60);

  if (error) {
    console.error("Detalle del error de Supabase:", JSON.stringify(error, null, 2));
  }

  // Filtramos solo los productos que tengan coordenadas para enviarlos al mapa
  const productsWithLocation = products?.filter(p => p.latitude && p.longitude) || [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      <Sidebar />
      <main className="flex-1 p-4 sm:ml-64 sm:p-8">
        <div className="mx-auto max-w-6xl">
          
          <header className="mb-10 sm:mb-12">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Cosechas Frescas a tu alrededor
            </h1>
            <p className="mt-3 text-base font-medium text-slate-500 sm:text-lg">
              Explora el Radar de AgroMatch y encuentra a los productores más cercanos.
            </p>
          </header>

          {/* 🛡️ OBSERVATORIO REFERENCIAL DE PRECIOS HISTÓRICOS (DL 211 / Ley 19.628 / 21.719) 🛡️ */}
          <div className="mb-12">
            <PricePanel />
          </div>

          {/* REFERENCIA SECUNDARIA MERCADO MAYORISTA (Datos de ODEPA) */}
          <div className="mb-12">
            <MarketPanel />
          </div>

          {/* 🔥 EL RADAR SATELITAL 🔥 */}
          <div className="mb-12">
            <MapRadarWrapper products={productsWithLocation} />
          </div>

          <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
            <h2 className="text-2xl font-bold text-slate-800">Catálogo Completo</h2>
            <span className="rounded-full bg-green-100 px-4 py-1.5 text-sm font-bold text-green-700">
              {products?.length || 0} disponibles
            </span>
          </div>

          {products && products.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <div key={product.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
                  
                  <div className="relative h-48 w-full border-b border-slate-100 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img 
                      src={product.image_url || '/images/no-image.svg'} 
                      alt={product.name} 
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {product.latitude && (
                      <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 shadow-sm backdrop-blur-sm">
                        <span className="text-[10px] font-bold text-blue-600">📍 En el mapa</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="mb-2 line-clamp-1 text-xl font-bold text-slate-900">{product.name}</h3>
                    <p className="mb-4 flex-1 line-clamp-2 text-sm text-slate-600">
                      {product.description}
                    </p>
                    
                    <div className="mb-5 space-y-2 border-t border-slate-100 pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500">Stock disponible:</span>
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-sm font-bold text-slate-800">{product.stock_kg} kg</span>
                      </div>
                    </div>

                    <div className="mb-5 flex items-baseline justify-between">
                      <span className="text-sm font-medium text-slate-500">Precio</span>
                      <div className="text-right">
                        <span className="text-2xl font-extrabold text-green-600">
                          ${Number(product.price_per_kg).toLocaleString('es-CL')}
                        </span>
                        <span className="text-sm font-medium text-slate-500"> / kg</span>
                      </div>
                    </div>

                    <Link 
                      href={`/?chat=${product.id}`}
                      scroll={false} 
                      className="mt-auto block w-full rounded-lg bg-slate-800 py-3 text-center font-bold text-white transition-colors hover:bg-slate-900"
                    >
                      Contactar 💬
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
              <span className="mb-4 block text-4xl">🚜</span>
              <p className="text-lg font-medium text-slate-500">
                Aún no hay cosechas publicadas.
              </p>
            </div>
          )}
        </div>
      </main>

      <Suspense fallback={null}>
        <ChatWidget />
      </Suspense>
    </div>
  );
}