import { describe, it, expect } from 'vitest';
import { validateImageFile, MAX_IMAGE_BYTES } from './imageUpload';

describe('validateImageFile', () => {
  it('acepta JPG, PNG y WEBP y deriva la extension del tipo MIME', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 1000 })).toEqual({ ok: true, ext: 'jpg' });
    expect(validateImageFile({ type: 'image/png', size: 1000 })).toEqual({ ok: true, ext: 'png' });
    expect(validateImageFile({ type: 'image/webp', size: 1000 })).toEqual({ ok: true, ext: 'webp' });
  });

  it('rechaza tipos no permitidos (SVG, HTML, ejecutables, vacio)', () => {
    for (const type of ['image/svg+xml', 'text/html', 'application/x-msdownload', '']) {
      expect(validateImageFile({ type, size: 1000 }).ok).toBe(false);
    }
  });

  it('rechaza archivos mayores al limite y acepta el limite exacto', () => {
    expect(validateImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 }).ok).toBe(false);
    expect(validateImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES }).ok).toBe(true);
  });
});
