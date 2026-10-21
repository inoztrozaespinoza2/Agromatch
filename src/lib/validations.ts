// Validaciones de entrada para AgroMatch.
// Proporcionan defensa en profundidad en el cliente antes de llamar a Supabase.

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

  const desc = typeof input.description === 'string' ? input.description.trim() : '';
  if (desc.length > 1000) {
    return { ok: false, error: 'La descripción no puede exceder 1000 caracteres.' };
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
  return { ok: true, data: trimmed };
}
