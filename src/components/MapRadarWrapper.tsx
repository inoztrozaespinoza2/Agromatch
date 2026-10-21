"use client";

import dynamic from 'next/dynamic';

// 1. Cargamos el mapa dinámicamente sin SSR desde este componente de cliente
const MapRadar = dynamic(() => import('./MapRadar'), { 
  ssr: false, 
  loading: () => (
    <div className="flex h-125 w-full items-center justify-center rounded-2xl bg-slate-100 animate-pulse border-4 border-white shadow-xl">
      <span className="font-bold text-slate-400">Desplegando radar satelital... 🛰️</span>
    </div>
  )
});

interface ProductLocation {
  id: string;
  name: string;
  price_per_kg: number;
  latitude: number;
  longitude: number;
}

export default function MapRadarWrapper({ products }: { products: ProductLocation[] }) {
  return <MapRadar products={products} />;
}