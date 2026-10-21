// Validacion de imagenes antes de subirlas a Supabase Storage.
// La extension se deriva del tipo MIME permitido, no del nombre del archivo del usuario.
// Esto es una validacion de cliente (mejora UX y reduce abuso accidental): los limites
// reales deben configurarse tambien en el bucket (tamano maximo y tipos MIME permitidos).

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export type ImageCheck = { ok: true; ext: string } | { ok: false; error: string };

export function validateImageFile(file: { type: string; size: number }): ImageCheck {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return { ok: false, error: 'Formato no permitido. Usa una imagen JPG, PNG o WEBP.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'La imagen supera el tamaño máximo de 5 MB.' };
  }
  return { ok: true, ext };
}
