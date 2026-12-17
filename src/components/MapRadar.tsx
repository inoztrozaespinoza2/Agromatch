"use client";

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Link from 'next/link';

// Arreglo visual para los íconos de Leaflet en Next.js (autoalojados en public/leaflet)
const icon = L.icon({
  iconUrl: '/leaflet/marker-icon.png',
  iconRetinaUrl: '/leaflet/marker-icon-2x.png',
  shadowUrl: '/leaflet/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const userLocationIcon = L.icon({
  iconUrl: '/leaflet/marker-icon-red.svg',
  shadowUrl: '/leaflet/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

interface ProductLocation {
  id: string;
  name: string;
  price_per_kg: number;
  latitude: number;
  longitude: number;
}

export default function MapRadar({ products }: { products: ProductLocation[] }) {
  // Inicia inmediatamente centrado en Chillán (Ñuble) para no bloquear 15s esperando GPS
  const [userLocation, setUserLocation] = useState<[number, number]>([-36.6066, -72.1034]);

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        () => {
          // Mantener centro por defecto en Chillán si el usuario rechaza o falla el GPS
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    }
  }, []);

  return (
    <div className="relative h-125 w-full overflow-hidden rounded-2xl border-4 border-white shadow-xl">
      <MapContainer 
        center={userLocation} 
        zoom={12} 
        scrollWheelZoom={false} 
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Pin rojo para la ubicación del comprador */}
        <Marker position={userLocation} icon={userLocationIcon}>
          <Popup>¡Tú estás aquí! 📍</Popup>
        </Marker>

        {/* Pines azules para las cosechas de los productores */}
        {products.map((product) => {
          if (!product.latitude || !product.longitude) return null;
          
          return (
            <Marker key={product.id} position={[product.latitude, product.longitude]} icon={icon}>
              <Popup>
                <div className="text-center font-sans">
                  <h3 className="text-base font-bold text-slate-900">{product.name}</h3>
                  <p className="my-1 text-lg font-extrabold text-green-600">${Number(product.price_per_kg).toLocaleString('es-CL')}/kg</p>
                  <Link 
                    href={`/?chat=${product.id}`}
                    className="mt-2 block w-full rounded bg-slate-800 px-3 py-1 text-center text-sm font-bold text-white hover:bg-slate-900"
                  >
                    Contactar
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
