"use client";

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Link from 'next/link';

// Arreglo visual para los íconos de Leaflet en Next.js
const icon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface ProductLocation {
  id: string;
  name: string;
  price_per_kg: number;
  latitude: number;
  longitude: number;
}

export default function MapRadar({ products }: { products: ProductLocation[] }) {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  useEffect(() => {
    // Pedimos permiso al usuario para saber su ubicación actual
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.error("Error obteniendo ubicación:", error);
          // Si el usuario rechaza dar su ubicación, centramos el mapa por defecto
          setTimeout(() => {
            setUserLocation([-36.6066, -72.1034]);
          }, 0);
        },
        // 🔥 AQUÍ ESTÁ LA MAGIA: Forzamos la máxima precisión del chip GPS 🔥
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    } else {
      setTimeout(() => {
        setUserLocation([-36.6066, -72.1034]);
      }, 0);
    }
  }, []);

  if (!userLocation) {
    return (
      <div className="flex h-100 w-full items-center justify-center rounded-2xl bg-slate-100 text-slate-500 animate-pulse">
        Encendiendo radar satelital... 🛰️
      </div>
    );
  }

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
        <Marker position={userLocation} icon={L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41]
        })}>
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
                  <p className="my-1 text-lg font-extrabold text-green-600">${product.price_per_kg}/kg</p>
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