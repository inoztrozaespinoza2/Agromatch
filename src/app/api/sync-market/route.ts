import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Usamos la llave maestra que acabas de sacar de Supabase
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  try {
    const resourceId = process.env.ODEPA_RESOURCE_ID;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let odepaRecords: any[] = [];

    // Si tenemos el ID real, consumimos la API oficial de ODEPA
    if (resourceId && resourceId !== 'mock_id_por_ahora') {
      const url = `https://datos.odepa.gob.cl/api/3/action/datastore_search?resource_id=${resourceId}&limit=100`;
      const response = await fetch(url);
      const data = await response.json();

      if (!data.success) {
        throw new Error("La API de ODEPA rechazó la conexión o el ID es inválido.");
      }
      odepaRecords = data.result.records;
    } else {
      // ⚠️ MOCK DE RESPALDO: Usamos estos datos simulados para probar que tu base de datos y tu llave secreta funcionan bien.
      console.log("Usando datos de prueba. Más adelante conectaremos el ID real de ODEPA.");
      odepaRecords = [
        { "Producto": "Papa", "Variedad": "Asterix", "Calidad": "Primera", "Mercado": "Mayorista Lo Valledor", "Región": "Metropolitana", "Precio Minimo": 580, "Precio Maximo": 640, "Precio Promedio": 610, "Unidad": "$/kg", "Fecha": "2026-09-08" },
        { "Producto": "Papa", "Variedad": "Asterix", "Calidad": "Primera", "Mercado": "Mayorista Lo Valledor", "Región": "Metropolitana", "Precio Minimo": 650, "Precio Maximo": 700, "Precio Promedio": 680, "Unidad": "$/kg", "Fecha": "2026-09-09" },
        { "Producto": "Tomate", "Variedad": "Larga Vida", "Calidad": "Primera", "Mercado": "Vega Central", "Región": "Metropolitana", "Precio Minimo": 800, "Precio Maximo": 900, "Precio Promedio": 850, "Unidad": "$/kg", "Fecha": "2026-09-09" }
      ];
    }

    // Normalizamos los datos para que encajen perfectos en tu tabla
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recordsToInsert = odepaRecords.map((record: any) => ({
      source: 'ODEPA',
      source_dataset: 'mayoristas_frutas_hortalizas',
      product_name: record['Producto'],
      variety: record['Variedad'],
      quality: record['Calidad'],
      market: record['Mercado'],
      region: record['Región'],
      min_price: typeof record['Precio Minimo'] === 'string' ? parseFloat(record['Precio Minimo'].replace(',', '.')) : record['Precio Minimo'],
      max_price: typeof record['Precio Maximo'] === 'string' ? parseFloat(record['Precio Maximo'].replace(',', '.')) : record['Precio Maximo'],
      avg_price: typeof record['Precio Promedio'] === 'string' ? parseFloat(record['Precio Promedio'].replace(',', '.')) : record['Precio Promedio'],
      unit: record['Unidad'] || '$/kg',
      record_date: record['Fecha'],
    }));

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
      sample: recordsToInsert[0]
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    console.error("Error crítico en sincronización:", error);
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}