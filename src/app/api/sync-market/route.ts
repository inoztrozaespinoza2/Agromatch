import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createHash, timingSafeEqual } from 'node:crypto';

// SEGURIDAD: esta ruta escribe con la llave maestra (service role), que ignora RLS.
// Por eso exige el secreto CRON_SECRET en la cabecera "Authorization: Bearer <secreto>"
// (Vercel Cron lo envia automaticamente cuando CRON_SECRET esta definido).
// Si CRON_SECRET no esta configurado, la ruta se cierra (fail-closed).
export const dynamic = 'force-dynamic';

const MAX_RECORDS = 100;
const ODEPA_TIMEOUT_MS = 10_000;

// Comparacion en tiempo constante (se comparan hashes de longitud fija).
const MIN_SECRET_LENGTH = 16;

// Un secreto ausente o demasiado corto se considera "no configurado" (fail-closed).
function getSecret(): string | null {
  const secret = process.env.CRON_SECRET;
  return secret && secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

function isAuthorized(request: Request): boolean {
  const secret = getSecret();
  if (!secret) return false;
  const header = request.headers.get('authorization') ?? '';
  const expected = createHash('sha256').update(`Bearer ${secret}`).digest();
  const received = createHash('sha256').update(header).digest();
  return timingSafeEqual(expected, received);
}

// Convierte "580,5" / "580" / 580 en numero (coma decimal); devuelve null si no es un precio valido.
// No interpreta separadores de miles ("1.200" se leeria como 1.2): confirmar el formato real de ODEPA.
function toPrice(value: unknown): number | null {
  const n = typeof value === 'string' ? parseFloat(value.replace(',', '.')) : value;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
}

function toText(value: unknown, maxLen = 120): string | null {
  return typeof value === 'string' && value.trim() !== '' && value.length <= maxLen ? value.trim() : null;
}

export async function GET(request: Request) {
  if (!getSecret()) {
    console.error(`sync-market: CRON_SECRET ausente o menor a ${MIN_SECRET_LENGTH} caracteres; ruta deshabilitada.`);
    return NextResponse.json({ success: false, error: 'No disponible' }, { status: 503 });
  }
  if (!isAuthorized(request)) {
    return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
  }

  try {
    // Usamos la llave maestra solo en el servidor y solo despues de autorizar la peticion
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const resourceId = process.env.ODEPA_RESOURCE_ID;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let odepaRecords: any[] = [];

    // Si tenemos el ID real, consumimos la API oficial de ODEPA
    if (resourceId && resourceId !== 'mock_id_por_ahora') {
      const url = `https://datos.odepa.gob.cl/api/3/action/datastore_search?resource_id=${encodeURIComponent(resourceId)}&limit=${MAX_RECORDS}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(ODEPA_TIMEOUT_MS) });
      if (!response.ok) {
        throw new Error(`ODEPA respondio con estado ${response.status}`);
      }
      const data = await response.json();

      if (!data.success || !Array.isArray(data.result?.records)) {
        throw new Error("La API de ODEPA rechazó la conexión o el ID es inválido.");
      }
      odepaRecords = data.result.records.slice(0, MAX_RECORDS);
    } else {
      // SEGURIDAD: los datos simulados NUNCA se escriben por accidente. Solo se usan fuera de
      // produccion y con ALLOW_MOCK_SYNC=true explicito (el .env.local suele apuntar a la base real).
      if (process.env.NODE_ENV === 'production' || process.env.ALLOW_MOCK_SYNC !== 'true') {
        console.error('sync-market: ODEPA_RESOURCE_ID no configurado y el mock no esta permitido; no se escribio nada.');
        return NextResponse.json({ success: false, error: 'No disponible' }, { status: 503 });
      }
      // ⚠️ MOCK DE RESPALDO: Usamos estos datos simulados para probar que tu base de datos y tu llave secreta funcionan bien.
      console.log("Usando datos de prueba. Más adelante conectaremos el ID real de ODEPA.");
      odepaRecords = [
        { "Producto": "Papa", "Variedad": "Asterix", "Calidad": "Primera", "Mercado": "Mayorista Lo Valledor", "Región": "Metropolitana", "Precio Minimo": 580, "Precio Maximo": 640, "Precio Promedio": 610, "Unidad": "$/kg", "Fecha": "2026-09-08" },
        { "Producto": "Papa", "Variedad": "Asterix", "Calidad": "Primera", "Mercado": "Mayorista Lo Valledor", "Región": "Metropolitana", "Precio Minimo": 650, "Precio Maximo": 700, "Precio Promedio": 680, "Unidad": "$/kg", "Fecha": "2026-09-09" },
        { "Producto": "Tomate", "Variedad": "Larga Vida", "Calidad": "Primera", "Mercado": "Vega Central", "Región": "Metropolitana", "Precio Minimo": 800, "Precio Maximo": 900, "Precio Promedio": 850, "Unidad": "$/kg", "Fecha": "2026-09-09" }
      ];
    }

    // Normalizamos los datos para que encajen perfectos en tu tabla,
    // descartando registros con campos clave ausentes o con precios/fechas invalidos
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recordsToInsert = odepaRecords.flatMap((record: any) => {
      const product_name = toText(record?.['Producto']);
      const market = toText(record?.['Mercado']);
      const region = toText(record?.['Región']);
      const record_date = typeof record?.['Fecha'] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(record['Fecha'])
        ? record['Fecha'].slice(0, 10)
        : null;
      const min_price = toPrice(record?.['Precio Minimo']);
      const max_price = toPrice(record?.['Precio Maximo']);
      const avg_price = toPrice(record?.['Precio Promedio']);

      if (!product_name || !market || !region || !record_date ||
          min_price === null || max_price === null || avg_price === null) {
        return [];
      }

      return [{
        source: 'ODEPA',
        source_dataset: 'mayoristas_frutas_hortalizas',
        product_name,
        variety: toText(record['Variedad']),
        quality: toText(record['Calidad']),
        market,
        region,
        min_price,
        max_price,
        avg_price,
        unit: toText(record['Unidad'], 20) || '$/kg',
        record_date,
      }];
    });

    const discarded = odepaRecords.length - recordsToInsert.length;
    if (discarded > 0) {
      console.warn(`sync-market: ${discarded} registros descartados por datos invalidos.`);
    }

    if (recordsToInsert.length === 0) {
      return NextResponse.json({ success: true, message: 'Sin registros validos para procesar.', processed: 0, discarded });
    }

    // Insertamos los datos en Supabase! (Upsert sirve para actualizar si ya existen)
    const { error } = await supabaseAdmin
      .from('official_market_prices')
      .upsert(recordsToInsert, {
        onConflict: 'source, product_name, variety, quality, market, record_date',
        ignoreDuplicates: false
      });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: `¡Sincronización exitosa! Se procesaron ${recordsToInsert.length} registros oficiales.`,
      processed: recordsToInsert.length,
      discarded,
    });

  } catch (error: unknown) {
    // El detalle va solo al log del servidor; al cliente se le devuelve un mensaje generico.
    console.error("Error crítico en sincronización:", error instanceof Error ? error.message : error);
    return NextResponse.json({ success: false, error: 'Error en la sincronización' }, { status: 500 });
  }
}
