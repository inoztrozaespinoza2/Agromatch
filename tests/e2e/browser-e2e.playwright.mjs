/**
 * H-09: Plantilla de pruebas E2E en navegador real Chromium (Playwright) para Staging.
 *
 * Requiere instalar `@playwright/test` en CI/Staging (fuera de Fase 1.2):
 *   npx playwright install chromium
 *   STAGING_BASE_URL="https://staging.example" npx playwright test tests/e2e/browser-e2e.playwright.mjs
 *
 * Nota: Se mantiene con extensión `.mjs` e importación dinámica de `@playwright/test`
 * para documentar y versionar los casos reales sin alterar `package.json` ni TypeScript.
 */

export async function runPlaywrightSecuritySuite() {
  const playwrightMod = '@playwright/test';
  const { chromium } = await import(playwrightMod);
  const baseUrl = process.env.STAGING_BASE_URL || 'http://127.0.0.1:3000';

  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const cspViolations = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().toLowerCase().includes('content security policy')) {
      cspViolations.push(msg.text());
    }
  });

  // 1. Verificar carga de catálogo, Leaflet con iconos locales y pizarra sin errores CSP
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  const markerCheck = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs.every((img) => !img.src.includes('dicebear.com') && !img.src.includes('unpkg.com'));
  });
  if (!markerCheck) {
    throw new Error('Se detectaron imágenes externas bloqueadas/obsoletas en el DOM.');
  }

  // 2. Acceso anónimo a /admin redirige a /login en navegador real
  await page.goto(`${baseUrl}/admin`, { waitUntil: 'networkidle' });
  if (!page.url().includes('/login')) {
    throw new Error(`Acceso anónimo a /admin no redirigió a /login: ${page.url()}`);
  }

  if (cspViolations.length > 0) {
    throw new Error(`Violaciones CSP detectadas en navegador real: ${cspViolations.join(' | ')}`);
  }

  await browser.close();
}
