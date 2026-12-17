import { describe, it, expect } from 'vitest';
import { detectProhibitedContactInfo } from './contactFilter';

describe('Filtro anti-contacto y anti-desintermediación (contactFilter)', () => {
  it('permite mensajes legítimos de negociación agrícola sin falsos positivos', () => {
    const allowedMessages = [
      'Hola, necesito 500 kg de papas asterix para el lunes 14/12/2026 en Chillán.',
      '¿Podemos cerrar en $850 por kilo si llevo 2500 kilos?',
      'Tengo 1.200 kg de sandías primera calidad, retiro en Coihueco a $1.200/kg.',
      'El presupuesto total es de $1.500.000 CLP por 1500 kg.',
      'Te compro 100 sacos y 20 cajas de tomate larga vida para el 20-12-2026.',
      '¿Aceptas pago con Webpay dentro de AgroMatch?',
    ];

    for (const msg of allowedMessages) {
      const res = detectProhibitedContactInfo(msg);
      expect(res.blocked, `Falso positivo en: "${msg}"`).toBe(false);
    }
  });

  it('bloquea números telefónicos chilenos en formatos estándar y ofuscados', () => {
    const blockedPhones = [
      'Llámame al +56 9 8765 4321',
      'Mi número es 56987654321',
      'Háblame al 9 8765 4321',
      'Fono: 9-8765-4321',
      'Contacto 9.8765.4321',
      'Mi fono fijo es +56 42 221 1234',
      'Anota: 9️⃣8️⃣7️⃣6️⃣5️⃣4️⃣3️⃣2️⃣1️⃣',
      'Es nueve ocho siete seis cinco cuatro tres dos',
      'Te paso mi número 98 76 54 32 1',
    ];

    for (const msg of blockedPhones) {
      const res = detectProhibitedContactInfo(msg);
      expect(res.blocked, `No bloqueó teléfono: "${msg}"`).toBe(true);
      expect(res.category).toBe('phone');
    }
  });

  it('bloquea correos electrónicos estándar y ofuscados', () => {
    const blockedEmails = [
      'Escríbeme a productor@campo.cl',
      'Mi correo es juan.perez arroba gmail punto com',
      'Mándame la cotización a juan[at]empresa.cl',
      'Hablemos por hotmail mejor',
      'Te dejo mi outlook para coordinar',
    ];

    for (const msg of blockedEmails) {
      const res = detectProhibitedContactInfo(msg);
      expect(res.blocked, `No bloqueó correo: "${msg}"`).toBe(true);
      expect(res.category).toBe('email');
    }
  });

  it('bloquea referencias a WhatsApp, redes sociales, handles y enlaces externos', () => {
    const blockedPlatforms = [
      'Hablemos mejor por WhatsApp',
      'Mándame un wsp',
      'Búscame en Instagram',
      'Mi usuario es @agro_nuble_chillan',
      'Escríbeme por telegram para cerrar afuera',
      'Entra a https://miagricola.cl para comprar directo',
      'Revisa wa.me/56987654321',
      'Visita www.frutasnuble.cl',
    ];

    for (const msg of blockedPlatforms) {
      const res = detectProhibitedContactInfo(msg);
      expect(res.blocked, `No bloqueó plataforma/URL: "${msg}"`).toBe(true);
      expect(['platform', 'url']).toContain(res.category);
    }
  });
});
