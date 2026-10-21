import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  // Cabeceras de seguridad basicas. No se define CSP todavia: el mapa carga recursos de
  // unpkg, OpenStreetMap, GitHub raw y cdnjs, y Supabase usa HTTP + WebSocket; una CSP
  // requiere probarla en navegador.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // La geolocalizacion se usa en el mapa y en el panel de productor (mismo origen).
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
