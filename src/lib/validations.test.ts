import { describe, it, expect } from 'vitest';
import {
  validatePurchaseOrder,
  validateProductInput,
  validateSignupRole,
  validateChatMessage,
  validateProfileName,
  validateSalesOrderInput,
  extractRequestedKgFromMessages,
} from './validations';

describe('validatePurchaseOrder', () => {
  it('valida órdenes correctas y normaliza números', () => {
    const res = validatePurchaseOrder({
      productName: '  Papas Asterix  ',
      desiredKg: '500,5',
      maxPricePerKg: '650',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.product_name).toBe('Papas Asterix');
      expect(res.data.desired_kg).toBe(500.5);
      expect(res.data.max_price_per_kg).toBe(650);
    }
  });

  it('rechaza nombres vacíos o excesivamente largos', () => {
    expect(validatePurchaseOrder({ productName: '   ', desiredKg: 10, maxPricePerKg: 10 }).ok).toBe(false);
    expect(validatePurchaseOrder({ productName: 'a'.repeat(101), desiredKg: 10, maxPricePerKg: 10 }).ok).toBe(false);
  });

  it('rechaza kg inválidos, cero, negativos o exorbitantes', () => {
    for (const invalidKg of [0, -10, 'abc', NaN, Infinity, 2_000_000]) {
      const res = validatePurchaseOrder({ productName: 'Tomates', desiredKg: invalidKg, maxPricePerKg: 100 });
      expect(res.ok).toBe(false);
    }
  });

  it('rechaza precios inválidos, cero, negativos o exorbitantes', () => {
    for (const invalidPrice of [0, -500, 'invalido', NaN, Infinity, 200_000_000]) {
      const res = validatePurchaseOrder({ productName: 'Tomates', desiredKg: 50, maxPricePerKg: invalidPrice });
      expect(res.ok).toBe(false);
    }
  });
});

describe('validateProductInput', () => {
  it('valida productos correctos con stock y precio válidos', () => {
    const res = validateProductInput({
      name: '  Cebollas Moradas ',
      pricePerKg: '450,75',
      stockKg: '1200',
      description: 'Cosecha fresca',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.name).toBe('Cebollas Moradas');
      expect(res.data.price_per_kg).toBe(450.75);
      expect(res.data.stock_kg).toBe(1200);
      expect(res.data.description).toBe('Cosecha fresca');
    }
  });

  it('permite stock 0 pero rechaza stock negativo', () => {
    expect(validateProductInput({ name: 'Papas', pricePerKg: 100, stockKg: 0 }).ok).toBe(true);
    expect(validateProductInput({ name: 'Papas', pricePerKg: 100, stockKg: -5 }).ok).toBe(false);
  });

  it('rechaza nombre vacío y precio <= 0', () => {
    expect(validateProductInput({ name: '', pricePerKg: 100, stockKg: 10 }).ok).toBe(false);
    expect(validateProductInput({ name: 'Papas', pricePerKg: 0, stockKg: 10 }).ok).toBe(false);
    expect(validateProductInput({ name: 'Papas', pricePerKg: -10, stockKg: 10 }).ok).toBe(false);
  });
});

describe('validateSignupRole', () => {
  it('solo permite roles legítimos y sanitiza cualquier otro a cliente', () => {
    expect(validateSignupRole('productor')).toBe('productor');
    expect(validateSignupRole('cliente')).toBe('cliente');
    expect(validateSignupRole('admin')).toBe('cliente');
    expect(validateSignupRole('superuser')).toBe('cliente');
    expect(validateSignupRole(null)).toBe('cliente');
    expect(validateSignupRole(undefined)).toBe('cliente');
  });
});

describe('validateChatMessage', () => {
  it('acepta mensajes válidos y remueve espacios sobrantes', () => {
    const res = validateChatMessage('   Hola, me interesa tu producto.   ');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toBe('Hola, me interesa tu producto.');
    }
  });

  it('rechaza mensajes vacíos o que solo contienen espacios', () => {
    expect(validateChatMessage('').ok).toBe(false);
    expect(validateChatMessage('   \n\t  ').ok).toBe(false);
  });

  it('rechaza mensajes de más de 2000 caracteres', () => {
    expect(validateChatMessage('a'.repeat(2001)).ok).toBe(false);
    expect(validateChatMessage('a'.repeat(2000)).ok).toBe(true);
  });

  it('bloquea correos, teléfonos y redes sociales en chat, productos, órdenes y perfil', () => {
    expect(validateChatMessage('Háblame al +56 9 8765 4321').ok).toBe(false);
    expect(validateChatMessage('Mi correo es campo@gmail.com').ok).toBe(false);
    expect(validateChatMessage('Sigamos por whatsapp').ok).toBe(false);

    expect(
      validateProductInput({
        name: 'Papas frescas',
        pricePerKg: 700,
        stockKg: 200,
        description: 'Contactar al wsp 9 8765 4321',
      }).ok
    ).toBe(false);

    expect(
      validatePurchaseOrder({
        productName: 'Tomates escribir a comprador@mail.cl',
        desiredKg: 100,
        maxPricePerKg: 900,
      }).ok
    ).toBe(false);

    expect(validateProfileName('Juan Pérez').ok).toBe(true);
    expect(validateProfileName('Juan +56987654321').ok).toBe(false);
    expect(validateProfileName('juan@gmail.com').ok).toBe(false);

    expect(
      validateSalesOrderInput({
        cropName: 'Tomates Larga Vida',
        quantityKg: 200,
        pricePerKg: 850,
        commune: 'San Carlos',
      }).ok
    ).toBe(true);
    expect(
      validateSalesOrderInput({
        cropName: 'Tomates llamar 9 8765 4321',
        quantityKg: 200,
        pricePerKg: 850,
      }).ok
    ).toBe(false);

    expect(
      extractRequestedKgFromMessages(
        [
          { sender_id: 'prod-1', content: 'Tengo 5000 kg de choclo' },
          { sender_id: 'buyer-1', content: 'ya quiero 500 kilos' },
        ],
        'buyer-1'
      )
    ).toBe(500);
    expect(
      extractRequestedKgFromMessages(
        [
          { sender_id: 'buyer-1', content: 'necesito 1.200 kg de papas' },
          { sender_id: 'buyer-1', content: 'mejor dame 300kg nomas' },
        ],
        'buyer-1'
      )
    ).toBe(300);
  });
});
