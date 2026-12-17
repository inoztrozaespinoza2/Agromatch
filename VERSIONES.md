# Versiones del proyecto AgroMatch

Fuente de verdad: `package.json` (rangos) y `package-lock.json` (versiones exactas instaladas).
Este archivo sólo resume las versiones del lock. Si actualizas dependencias, regenera esta tabla desde el lock.

## Entorno

- Node.js: >= 20.9.0 (mínimo exigido por Next.js 16.5.1)
- npm: usar `npm ci` para instalar exactamente lo del lock
- PostgreSQL: >= 15 (Supabase Cloud, extensión pgcrypto)

## Dependencias

| Tipo | Paquete | Rango en package.json | Versión instalada (lock) |
|---|---|---|---|
| Producción | `@supabase/supabase-js` | ^2.112.2 | 2.112.2 |
| Producción | `leaflet` | ^1.9.4 | 1.9.4 |
| Producción | `next` | ^16.5.1 | 16.5.1 |
| Producción | `react` | 19.2.8 | 19.2.8 |
| Producción | `react-dom` | 19.2.8 | 19.2.8 |
| Producción | `react-leaflet` | ^5.0.0 | 5.0.0 |
| Producción | `recharts` | ^3.10.1 | 3.10.1 |
| Desarrollo y pruebas | `@tailwindcss/postcss` | ^4 | 4.3.3 |
| Desarrollo y pruebas | `@types/leaflet` | ^1.9.22 | 1.9.22 |
| Desarrollo y pruebas | `@types/node` | ^20 | 20.19.43 |
| Desarrollo y pruebas | `@types/react` | ^19 | 19.2.18 |
| Desarrollo y pruebas | `@types/react-dom` | ^19 | 19.2.4 |
| Desarrollo y pruebas | `eslint` | ^9 | 9.39.5 |
| Desarrollo y pruebas | `eslint-config-next` | ^16.5.1 | 16.5.1 |
| Desarrollo y pruebas | `tailwindcss` | ^4 | 4.3.3 |
| Desarrollo y pruebas | `typescript` | ^5 | 5.9.3 |
| Desarrollo y pruebas | `vitest` | ^4.1.12 | 4.1.12 |

## Instalación y ejecución

```bash
npm ci
npm run dev
npm test
```
