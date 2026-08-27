import { supabase } from '@/infrastructure/database/supabaseClient';
import Sidebar from '@/components/Sidebar';
import ChatWidget from '@/components/ChatWidget';
import Link from 'next/link';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { data: products, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Detalle del error de Supabase:", JSON.stringify(error, null, 2));
  }

  return (
    // Transformamos el fondo en un contenedor flex (columna en celular, fila en PC)
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      
      {/* 1. LA NUEVA SIDEBAR A LA IZQUIERDA */}
      <Sidebar />

      {/* 2. EL CONTENIDO PRINCIPAL (Empujado a la derecha en PC con sm:ml-64) */}
      <main className="flex-1 p-4 sm:ml-64 sm:p-8">
        <div className="mx-auto max-w-6xl">
          
          <header className="mb-10 sm:mb-12">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Cosechas Frescas en Ñuble
            </h1>
            <p className="mt-3 text-base font-medium text-slate-500 sm:text-lg">
              Explora el Marketplace de AgroMatch y contacta directamente al productor.
            </p>
          </header>

          <div className="mb-6 flex items-center justify-between">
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
                      src={product.image_url || 'https://placehold.co/600x400/e2e8f0/64748b?text=Sin+Imagen'} 
                      alt={product.name} 
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute right-3 top-3 flex h-3 w-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]"></div>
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
                          ${product.price_per_kg}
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