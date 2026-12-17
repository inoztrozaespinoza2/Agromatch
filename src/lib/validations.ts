// Validaciones de entrada para AgroMatch.
// Proporcionan defensa en profundidad en el cliente antes de llamar a Supabase.
import { detectProhibitedContactInfo } from './contactFilter';

export interface PurchaseOrderInput {
  productName: string;
  desiredKg: string | number;
  maxPricePerKg: string | number;
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function validatePurchaseOrder(input: PurchaseOrderInput): ValidationResult<{
  product_name: string;
  desired_kg: number;
  max_price_per_kg: number;
}> {
  const name = typeof input.productName === 'string' ? input.productName.trim() : '';
  if (!name) {
    return { ok: false, error: 'Por favor indica el producto que buscas.' };
  }
  if (name.length > 100) {
    return { ok: false, error: 'El nombre del producto no puede exceder 100 caracteres.' };
  }
  const nameContactCheck = detectProhibitedContactInfo(name);
  if (nameContactCheck.blocked) {
    return {
      ok: false,
      error: nameContactCheck.reason || 'No se permiten datos de contacto en la orden de demanda.',
    };
  }

  const kg = typeof input.desiredKg === 'number' ? input.desiredKg : parseFloat(String(input.desiredKg).replace(',', '.'));
  if (isNaN(kg) || !Number.isFinite(kg) || kg <= 0) {
    return { ok: false, error: 'La cantidad en kg debe ser un número positivo mayor a 0.' };
  }
  if (kg > 1_000_000) {
    return { ok: false, error: 'La cantidad solicitada supera el límite máximo permitido.' };
  }

  const price = typeof input.maxPricePerKg === 'number' ? input.maxPricePerKg : parseFloat(String(input.maxPricePerKg).replace(',', '.'));
  if (isNaN(price) || !Number.isFinite(price) || price <= 0) {
    return { ok: false, error: 'El precio máximo por kg debe ser un número positivo mayor a 0.' };
  }
  if (price > 100_000_000) {
    return { ok: false, error: 'El precio especificado supera el valor razonable permitido.' };
  }

  return {
    ok: true,
    data: {
      product_name: name,
      desired_kg: kg,
      max_price_per_kg: price,
    },
  };
}

export interface ProductInput {
  name: string;
  pricePerKg: string | number;
  stockKg: string | number;
  description?: string;
}

export function validateProductInput(input: ProductInput): ValidationResult<{
  name: string;
  description: string;
  price_per_kg: number;
  stock_kg: number;
}> {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) {
    return { ok: false, error: 'El nombre de la cosecha es obligatorio.' };
  }
  if (name.length > 100) {
    return { ok: false, error: 'El nombre de la cosecha no puede exceder 100 caracteres.' };
  }
  const nameContactCheck = detectProhibitedContactInfo(name);
  if (nameContactCheck.blocked) {
    return {
      ok: false,
      error: nameContactCheck.reason || 'No se permiten datos de contacto en el nombre del producto.',
    };
  }

  const desc = typeof input.description === 'string' ? input.description.trim() : '';
  if (desc.length > 1000) {
    return { ok: false, error: 'La descripción no puede exceder 1000 caracteres.' };
  }
  const descContactCheck = detectProhibitedContactInfo(desc);
  if (descContactCheck.blocked) {
    return {
      ok: false,
      error: descContactCheck.reason || 'No se permiten datos de contacto en la descripción de la cosecha.',
    };
  }

  const price = typeof input.pricePerKg === 'number' ? input.pricePerKg : parseFloat(String(input.pricePerKg).replace(',', '.'));
  if (isNaN(price) || !Number.isFinite(price) || price <= 0) {
    return { ok: false, error: 'El precio por kg debe ser un número positivo mayor a 0.' };
  }

  const stock = typeof input.stockKg === 'number' ? input.stockKg : parseFloat(String(input.stockKg).replace(',', '.'));
  if (isNaN(stock) || !Number.isFinite(stock) || stock < 0) {
    return { ok: false, error: 'El stock disponible debe ser un número mayor o igual a 0.' };
  }

  return {
    ok: true,
    data: {
      name,
      description: desc,
      price_per_kg: price,
      stock_kg: stock,
    },
  };
}

export function validateSignupRole(role: unknown): 'cliente' | 'productor' {
  return role === 'productor' ? 'productor' : 'cliente';
}

export function validateProfileName(name: unknown): ValidationResult<string> {
  if (typeof name !== 'string') {
    return { ok: false, error: 'Por favor ingresa tu nombre completo.' };
  }
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { ok: false, error: 'El nombre completo debe tener al menos 2 caracteres.' };
  }
  if (trimmed.length > 120) {
    return { ok: false, error: 'El nombre completo no puede superar 120 caracteres.' };
  }
  const contactCheck = detectProhibitedContactInfo(trimmed);
  if (contactCheck.blocked) {
    return {
      ok: false,
      error:
        contactCheck.reason ||
        'El nombre de perfil no puede contener teléfonos, correos ni redes sociales.',
    };
  }
  return { ok: true, data: trimmed };
}

export interface SalesOrderInput {
  cropName: string;
  quantityKg: string | number;
  pricePerKg: string | number;
  commune?: string;
}

export function validateSalesOrderInput(input: SalesOrderInput): ValidationResult<{
  crop_type: string;
  quantity_units: number;
  price_per_unit: number;
  commune: string;
}> {
  const crop = typeof input.cropName === 'string' ? input.cropName.trim() : '';
  if (!crop) {
    return { ok: false, error: 'Indica el cultivo o producto de la orden de venta.' };
  }
  if (crop.length > 100) {
    return { ok: false, error: 'El nombre del cultivo no puede superar 100 caracteres.' };
  }
  const cropContactCheck = detectProhibitedContactInfo(crop);
  if (cropContactCheck.blocked) {
    return {
      ok: false,
      error: cropContactCheck.reason || 'La orden de venta no puede incluir datos de contacto.',
    };
  }

  const qty =
    typeof input.quantityKg === 'number'
      ? input.quantityKg
      : parseFloat(String(input.quantityKg).replace(',', '.'));
  if (isNaN(qty) || !Number.isFinite(qty) || qty <= 0 || qty > 1_000_000) {
    return { ok: false, error: 'La cantidad en kg debe ser un número positivo válido.' };
  }

  const price =
    typeof input.pricePerKg === 'number'
      ? input.pricePerKg
      : parseFloat(String(input.pricePerKg).replace(',', '.'));
  if (isNaN(price) || !Number.isFinite(price) || price <= 0 || price > 100_000_000) {
    return { ok: false, error: 'El precio unitario ($/kg) debe ser un número positivo válido.' };
  }

  const commune =
    typeof input.commune === 'string' && input.commune.trim().length > 0
      ? input.commune.trim().slice(0, 60)
      : 'Chillán';

  return {
    ok: true,
    data: {
      crop_type: crop,
      quantity_units: qty,
      price_per_unit: price,
      commune,
    },
  };
}

export function extractRequestedKgFromMessages(
  messages: { sender_id: string; content: string }[],
  buyerId: string
): number | null {
  if (!buyerId || !Array.isArray(messages) || messages.length === 0) return null;

  // Recorrer desde el mensaje más reciente del comprador hacia atrás
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.sender_id !== buyerId || typeof msg.content !== 'string') continue;

    // Coincide con "500 kg", "500kg", "500 kilos", "1.200 kilogramos", "2 toneladas"
    const match = msg.content.match(
      /\b(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(kg|kilos?|kilogramos?|ton|toneladas?)\b/i
    );
    if (!match) continue;

    const rawNum = match[1];
    const unit = match[2].toLowerCase();
    // Si tiene formato de miles chileno (ej. 1.200 o 12.500), quitar los puntos; si usa coma decimal, convertir a punto
    const normalizedNum = /^\d{1,3}(?:\.\d{3})+$/.test(rawNum)
      ? rawNum.replace(/\./g, '')
      : rawNum.replace(',', '.');
    const parsed = parseFloat(normalizedNum);
    if (!Number.isFinite(parsed) || parsed <= 0) continue;

    const kg = unit.startsWith('ton') ? parsed * 1000 : parsed;
    if (kg > 0 && kg <= 1_000_000) {
      return kg;
    }
  }

  return null;
}

export function validateChatMessage(content: unknown): ValidationResult<string> {
  if (typeof content !== 'string') {
    return { ok: false, error: 'El mensaje debe ser texto.' };
  }
  const trimmed = content.trim();
  if (!trimmed) {
    return { ok: false, error: 'No puedes enviar un mensaje vacío.' };
  }
  if (trimmed.length > 2000) {
    return { ok: false, error: 'El mensaje excede el límite de 2000 caracteres.' };
  }
  const contactCheck = detectProhibitedContactInfo(trimmed);
  if (contactCheck.blocked) {
    return {
      ok: false,
      error:
        contactCheck.reason ||
        'No está permitido compartir datos de contacto ni redes externas por el chat.',
    };
  }
  return { ok: true, data: trimmed };
}
