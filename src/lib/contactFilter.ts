// Filtro anti-desintermediación para AgroMatch (Chat, Cosechas, Demandas y Perfiles).
// Bloquea correos electrónicos, números telefónicos (incluyendo ofuscaciones comunes en Chile),
// enlaces externos y referencias a mensajería/redes sociales externas antes del pago.
// Fundamento: Libertad contractual (Art. 19 N.° 21 CPR), prevención de fraude y transparencia (Ley 19.496 / DS 6/2021).

export type ContactBlockCategory = 'phone' | 'email' | 'platform' | 'url';

export interface ContactFilterResult {
  blocked: boolean;
  category?: ContactBlockCategory;
  reason?: string;
}

const ZERO_WIDTH_REGEX = /[\u200B-\u200D\uFEFF\u00AD]/g;

const EMOJI_DIGIT_MAP: Record<string, string> = {
  '0️⃣': '0',
  '1️⃣': '1',
  '2️⃣': '2',
  '3️⃣': '3',
  '4️⃣': '4',
  '5️⃣': '5',
  '6️⃣': '6',
  '7️⃣': '7',
  '8️⃣': '8',
  '9️⃣': '9',
};

const EMAIL_STANDARD_REGEX = /[a-z0-9._%+-]+\s*@\s*[a-z0-9.-]+\.[a-z]{2,}/i;
const EMAIL_OBFUSCATED_REGEX =
  /\b(?:arroba|\[at\]|\(at\)|\[a\]|\(a\))\b|\b(?:gmail|hotmail|outlook|yahoo|icloud|protonmail|live\.cl|live\.com)\b/i;

const EXTERNAL_PLATFORM_REGEX =
  /\b(?:whats\s*app|wsp|wasap|watsap|guasap|wsap|wapp|telegram|tlgrm|instagram|insta|facebook|messenger|tiktok|signal|wechat|skype)\b/i;

const SOCIAL_HANDLE_REGEX = /(?:^|[\s,;(])@[a-z0-9._]{3,30}\b/i;

const URL_OR_DOMAIN_REGEX =
  /(?:https?:\/\/|www\.)\S+|\b(?:wa\.me|t\.me|ig\.me|fb\.me|bit\.ly|tinyurl\.com|linktr\.ee)\b|\b[a-z0-9-]{2,}\.(?:cl|com|net|org|io|me|app|site|online)\b/i;

// Teléfonos chilenos explícitos: +56 9 XXXX XXXX, 569XXXXXXXX, +56 2/42 XXXX XXXX, 09 XXXX XXXX, 9 XXXX XXXX
const CHILE_PREFIX_PHONE_REGEX =
  /(?:\+?\s*5\s*6)[\s.\-_/()]*9(?:[\s.\-_/()]*\d){7,8}\b|(?:\+?\s*5\s*6)[\s.\-_/()]*(?:2|3[2-5]|4[1-5]|5[1-8]|6[1-7]|7[1-5])(?:[\s.\-_/()]*\d){6,7}\b/;

const CHILE_MOBILE_9_REGEX =
  /(?<![$\d.,])(?:0?\s*9)(?:[\s.\-_/()]*\d){8}(?!\d)/;

// Números escritos con palabras en español (ej. "nueve ocho siete seis cinco cuatro tres dos")
const SPANISH_DIGIT_WORDS =
  '(?:cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)';
const SPELLED_PHONE_REGEX = new RegExp(
  `\\b${SPANISH_DIGIT_WORDS}(?:[\\s,.-]+${SPANISH_DIGIT_WORDS}){5,}\\b`,
  'i'
);

// Patrones legítimos del rubro agrícola que NO deben disparar falsos positivos de teléfono
const LEGITIMATE_PRICE_REGEX =
  /(?:\$|clp\s*)\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\b\d{1,3}(?:[.,]\d{3})*\s*(?:clp|pesos)\b/gi;
const LEGITIMATE_DATE_REGEX = /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g;
const LEGITIMATE_QUANTITY_REGEX =
  /\b\d+(?:[.,]\d+)?\s*(?:kg|kilos?|kilogramos?|ton|toneladas?|sacos?|cajas?|mallas?|unidades?|hect[aá]reas?|ha|km)\b/gi;

function normalizeForContactScan(raw: string): string {
  let normalized = raw.replace(ZERO_WIDTH_REGEX, '');
  for (const [emoji, digit] of Object.entries(EMOJI_DIGIT_MAP)) {
    normalized = normalized.split(emoji).join(digit);
  }
  return normalized;
}

function hasLongObfuscatedDigitRun(normalized: string): boolean {
  const withoutLegitNumbers = normalized
    .replace(LEGITIMATE_PRICE_REGEX, ' ')
    .replace(LEGITIMATE_DATE_REGEX, ' ')
    .replace(LEGITIMATE_QUANTITY_REGEX, ' ');

  // Secuencias de 8 a 12 dígitos separados opcionalmente por espacios/guiones/puntos/paréntesis
  const digitClusters = withoutLegitNumbers.match(/(?:\d[\s.\-_/()]*){8,12}/g);
  if (!digitClusters) return false;

  for (const cluster of digitClusters) {
    const digitsOnly = cluster.replace(/\D/g, '');
    if (digitsOnly.length >= 8 && digitsOnly.length <= 12) {
      return true;
    }
  }
  return false;
}

export function detectProhibitedContactInfo(text: string): ContactFilterResult {
  if (!text || typeof text !== 'string') {
    return { blocked: false };
  }

  const normalized = normalizeForContactScan(text);

  if (EMAIL_STANDARD_REGEX.test(normalized) || EMAIL_OBFUSCATED_REGEX.test(normalized)) {
    return {
      blocked: true,
      category: 'email',
      reason:
        'Por seguridad, no está permitido compartir correos electrónicos antes de concretar el pago en AgroMatch.',
    };
  }

  if (EXTERNAL_PLATFORM_REGEX.test(normalized) || SOCIAL_HANDLE_REGEX.test(normalized)) {
    return {
      blocked: true,
      category: 'platform',
      reason:
        'Por seguridad, no está permitido derivar la conversación a WhatsApp, redes sociales ni otras plataformas externas.',
    };
  }

  if (URL_OR_DOMAIN_REGEX.test(normalized)) {
    return {
      blocked: true,
      category: 'url',
      reason:
        'Por seguridad, no está permitido enviar enlaces externos ni dominios web en esta sección.',
    };
  }

  if (
    CHILE_PREFIX_PHONE_REGEX.test(normalized) ||
    CHILE_MOBILE_9_REGEX.test(normalized) ||
    SPELLED_PHONE_REGEX.test(normalized) ||
    hasLongObfuscatedDigitRun(normalized)
  ) {
    return {
      blocked: true,
      category: 'phone',
      reason:
        'Por seguridad, no está permitido compartir números telefónicos antes de concretar el pago dentro de AgroMatch.',
    };
  }

  return { blocked: false };
}
