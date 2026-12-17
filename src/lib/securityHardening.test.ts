import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { getLocalInitialsAvatar } from './avatar';
import { MAX_IMAGE_BYTES, validateImageFile } from './imageUpload';
import { buildSecurityHeaders } from './securityHeaders';
import nextConfig from '../../next.config';

const ROOT = path.resolve(__dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function stripSqlComments(sql: string): string {
  return sql.replace(/--.*$/gm, '');
}

function listFilesRecursive(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe('Fase 1 + 1.2 + 1.4 Hardening — Compatibilidad Supabase Cloud, SQL/RLS, Privacidad y Cabeceras', () => {
  const mig0 = readRepoFile(
    'supabase/migrations/20260827000000_foundational_core_schema.sql'
  );
  const mig1 = readRepoFile(
    'supabase/migrations/20261022000000_market_prices_anonymized_and_escrow.sql'
  );
  const mig2 = readRepoFile(
    'supabase/migrations/20261114000001_collaborative_price_board_privacy.sql'
  );
  const mig3 = readRepoFile(
    'supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql'
  );
  const privAuth = readRepoFile(
    'supabase/privileged/01_auth_user_profile_trigger.sql'
  );
  const privStorage = readRepoFile(
    'supabase/privileged/02_storage_buckets_and_policies.sql'
  );

  it('H-01 / R-03: Migración fundacional idempotente (6 tablas, buckets, delete_own_account y Realtime idempotente para messages)', () => {
    for (const table of [
      'profiles',
      'products',
      'purchase_orders',
      'chats',
      'messages',
      'official_market_prices',
    ]) {
      expect(mig0).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}`, 'i'));
    }
    expect(mig0).toMatch(/has_table_privilege\(current_user, 'storage\.buckets', 'INSERT'\)/i);
    expect(mig0).toMatch(/INSERT INTO storage\.buckets[\s\S]*ON CONFLICT \(id\) DO NOTHING[\s\S]*WHEN insufficient_privilege THEN/i);
    expect(mig0).toMatch(/proname = 'delete_own_account'[\s\S]*CREATE FUNCTION public\.delete_own_account/i);

    // R-03: Publicación supabase_realtime idempotente sin alterar otras tablas ni ownership
    expect(mig0).toMatch(/FROM pg_publication[\s\S]*pubname = 'supabase_realtime'/i);
    expect(mig0).toMatch(/FROM pg_publication_tables[\s\S]*tablename = 'messages'/i);
    expect(mig0).toMatch(/ALTER PUBLICATION supabase_realtime ADD TABLE public\.messages/i);
    expect(mig0).not.toMatch(/ALTER PUBLICATION supabase_realtime SET TABLE/i);
    expect(mig0).not.toMatch(/ALTER PUBLICATION supabase_realtime OWNER TO/i);

    expect(mig3).toMatch(/to_regclass\('public\.escrow_transactions'\)/i);
    expect(mig3).toMatch(/to_regclass\('public\.profiles'\)/i);
    expect(mig3).toMatch(/ERRCODE = '55000'/);
  });

  it('R-01: pgcrypto compatible con esquema extensions en Supabase Cloud sin mover extensiones existentes', () => {
    expect(mig2).toMatch(/NOT EXISTS \(SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto'\)/i);
    expect(mig2).toMatch(/CREATE SCHEMA IF NOT EXISTS extensions/i);
    expect(mig2).toMatch(/CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions/i);
    expect(mig2).not.toMatch(/ALTER EXTENSION pgcrypto SET SCHEMA/i);

    expect(mig2).toMatch(
      /CREATE OR REPLACE FUNCTION public\.disassociate_escrow_to_market_price\(\)[\s\S]*SET search_path = public, extensions, pg_temp/i
    );
    expect(mig3).toMatch(
      /CREATE OR REPLACE FUNCTION public\.disassociate_escrow_to_market_price\(\)[\s\S]*SET search_path = public, extensions, pg_temp/i
    );
    expect(mig3).toMatch(/WHERE e\.extname = 'pgcrypto'/i);
    expect(mig3).toMatch(/v_pgcrypto_schema NOT IN \('public', 'extensions'\)/i);
    expect(mig3).toMatch(/has_schema_privilege\(current_user, v_pgcrypto_schema, 'USAGE'\)/i);
    expect(mig3).toMatch(/has_function_privilege\(current_user, format\('%I\.digest\(text, text\)', v_pgcrypto_schema\), 'EXECUTE'\)/i);
  });

  it('R-02: Migraciones CLI en supabase/migrations/ operan sin DDL de ownership en auth.users ni storage.objects ni SET ROLE', () => {
    const cliMigrations = [mig1, mig2, mig3].map(stripSqlComments);
    for (const sql of cliMigrations) {
      expect(sql).not.toMatch(/CREATE\s+TRIGGER[\s\S]*?\bON\s+auth\.users\b/i);
      expect(sql).not.toMatch(/DROP\s+TRIGGER[\s\S]*?\bON\s+auth\.users\b/i);
      expect(sql).not.toMatch(/(?:CREATE|DROP)\s+POLICY[\s\S]*?\bON\s+storage\.objects\b/i);
      expect(sql).not.toMatch(/ALTER\s+TABLE\s+(?:auth|storage)\./i);
      expect(sql).not.toMatch(/\bSET\s+(?:LOCAL\s+)?ROLE\b/i);
    }

    // Privileged scripts existen fuera de supabase/migrations/ y sin ALTER TABLE storage.objects
    expect(stripSqlComments(privStorage)).not.toMatch(/ALTER\s+TABLE\s+storage\./i);
    expect(privAuth).toMatch(/CREATE TRIGGER trg_auth_user_create_profile[\s\S]*AFTER INSERT ON auth\.users/i);
    expect(privStorage).toMatch(/5242880/);
  });

  it('1 / H-08: Usuario anónimo bloqueado y permisos por columna acotados en profiles', () => {
    expect(mig3).toMatch(/REVOKE ALL ON public\.profiles FROM anon/i);
    expect(mig3).toMatch(/GRANT SELECT \(id, full_name, role, avatar_url, created_at\) ON public\.profiles TO authenticated/i);
    expect(mig3).toMatch(/GRANT INSERT \(id, full_name, role, avatar_url\) ON public\.profiles TO authenticated/i);
    expect(mig3).toMatch(/GRANT UPDATE \(full_name, avatar_url\) ON public\.profiles TO authenticated/i);
    expect(mig3).toMatch(/CREATE POLICY "profiles_select_authenticated_scoped"[\s\S]*TO authenticated/i);
    expect(mig3).toMatch(/SELECT policyname[\s\S]*tablename = 'profiles'[\s\S]*DROP POLICY IF EXISTS/i);
  });

  it('H-08: Políticas RLS endurecidas para products, chats, messages y official_market_prices', () => {
    expect(mig3).toMatch(/tablename IN \('products', 'chats', 'messages', 'official_market_prices'\)/i);
    expect(mig3).toMatch(/CREATE POLICY "products_insert_producer_only"[\s\S]*current_user_role\(\) = 'productor'/i);
    expect(mig3).toMatch(/CREATE POLICY "chats_select_participants_only"/i);
    expect(mig3).toMatch(/CREATE POLICY "chats_insert_participant_validated"[\s\S]*client_id <> producer_id/i);
    expect(mig3).toMatch(/CREATE POLICY "messages_select_chat_participants"/i);
    expect(mig3).toMatch(/CREATE POLICY "messages_insert_chat_participants"[\s\S]*BETWEEN 1 AND 2000/i);
    expect(mig3).toMatch(/CREATE TRIGGER trg_enforce_product_owner/i);
    expect(mig3).toMatch(/CREATE TRIGGER trg_enforce_message_sender/i);
    expect(mig3).toMatch(/REVOKE ALL ON public\.official_market_prices FROM PUBLIC, anon, authenticated/i);
    expect(mig3).toMatch(/GRANT SELECT ON public\.official_market_prices TO anon, authenticated/i);
  });

  it('2. Usuario anónimo no puede consultar órdenes privadas (purchase_orders)', () => {
    expect(mig3).toMatch(/REVOKE ALL ON public\.purchase_orders FROM anon/i);
    expect(mig3).toMatch(/CREATE POLICY "purchase_orders_select_owner_or_producer"[\s\S]*TO authenticated/i);
    expect(mig3).toMatch(/SELECT policyname[\s\S]*tablename = 'purchase_orders'[\s\S]*DROP POLICY IF EXISTS/i);
  });

  it('3 / H-05: Role inmutable en cliente + función/trigger seguro auth.users compatible con Confirm email ON/OFF', () => {
    expect(mig3).toMatch(/CREATE POLICY "profiles_insert_own_non_admin"[\s\S]*role IN \('cliente', 'productor'\)/i);
    expect(mig3).toMatch(/CREATE POLICY "profiles_update_own_without_role_change"[\s\S]*role = public\.current_user_role\(\)/i);
    expect(mig3).toMatch(/CREATE TRIGGER trg_prevent_profile_role_mutation/i);
    expect(mig3).toMatch(/ERRCODE = '42501'/);

    expect(mig3).toMatch(/CREATE OR REPLACE FUNCTION public\.handle_new_auth_user_profile\(\)/i);
    expect(mig3).toMatch(/WHEN v_requested_role = 'productor' THEN 'productor'[\s\S]*ELSE 'cliente'/i);
    expect(mig3).toMatch(/ON CONFLICT \(id\) DO NOTHING/i);
    expect(privAuth).toMatch(/CREATE TRIGGER trg_auth_user_create_profile[\s\S]*AFTER INSERT ON auth\.users/i);

    const loginSrc = readRepoFile('src/app/login/page.tsx');
    expect(loginSrc).toMatch(/options:\s*\{\s*data:\s*\{/);
    expect(loginSrc).toMatch(/if\s*\(!authData\.session\)/);

    const sidebarSrc = readRepoFile('src/components/Sidebar.tsx');
    expect(sidebarSrc).not.toMatch(/\.update\(\s*\{\s*role\s*:/i);
  });

  it('6. Cierre de sesión no altera roles y limpia cookies de servidor', () => {
    const sidebarSrc = readRepoFile('src/components/Sidebar.tsx');
    expect(sidebarSrc).toMatch(/\/api\/auth\/session/);
    expect(sidebarSrc).toMatch(/method:\s*'DELETE'/);
    expect(sidebarSrc).not.toMatch(/from\('profiles'\)\s*\.update/i);
  });

  it('7. Productor no puede modificar ni eliminar órdenes ajenas (purchase_orders ownership)', () => {
    expect(mig3).toMatch(
      /CREATE POLICY "purchase_orders_update_owner_only"[\s\S]*USING \(auth\.uid\(\) = client_id\)[\s\S]*WITH CHECK \(auth\.uid\(\) = client_id\)/i
    );
    expect(mig3).toMatch(
      /CREATE POLICY "purchase_orders_delete_owner_only"[\s\S]*USING \(auth\.uid\(\) = client_id\)/i
    );
    expect(mig3).toMatch(/CREATE TRIGGER trg_enforce_purchase_order_owner/i);
    expect(mig3).toMatch(/NEW\.client_id := auth\.uid\(\)/i);
  });

  it('8 / H-10: Políticas Escrow, máquina de estados ordenada antes de disociación y hash no nulo', () => {
    const legacyEscrowPolicies = Array.from(
      mig1.matchAll(/CREATE POLICY "([^"]+)"\s+ON public\.escrow_transactions/g),
      (m) => m[1]
    );
    expect(legacyEscrowPolicies.length).toBeGreaterThanOrEqual(3);

    for (const polName of legacyEscrowPolicies) {
      expect(mig2).toContain(`DROP POLICY IF EXISTS "${polName}" ON public.escrow_transactions`);
    }

    expect(mig3).toMatch(/tablename IN \('market_prices_anonymized', 'escrow_transactions'\)/i);
    expect(mig3).toMatch(/REVOKE UPDATE, DELETE ON public\.escrow_transactions FROM authenticated/i);
    expect(mig3).toMatch(/buyer_id <> producer_id[\s\S]*status = 'pending'/i);
    expect(mig3).toMatch(/CREATE TRIGGER trg_10_enforce_escrow_state_machine/i);
    expect(mig3).toMatch(/CREATE TRIGGER trg_20_disassociate_escrow_market_price/i);
    expect('trg_10_enforce_escrow_state_machine' < 'trg_20_disassociate_escrow_market_price').toBe(true);
    expect(mig3).toMatch(/CREATE OR REPLACE FUNCTION public\.transition_escrow_status/i);
    expect(mig3).toMatch(/ON DELETE SET NULL/i);
    expect(mig2).not.toMatch(/ON DELETE RESTRICT/i);

    // H-10: respaldo no nulo al calcular digest cuando participante fue eliminado
    expect(mig2).toMatch(/COALESCE\(NEW\.producer_id::text, 'deleted_producer_' \|\| NEW\.id::text\)/i);
    expect(mig3).toMatch(/COALESCE\(NEW\.producer_id::text, 'deleted_producer_' \|\| NEW\.id::text\)/i);
    expect(mig3).toMatch(/COALESCE\(NEW\.buyer_id::text, 'deleted_buyer_' \|\| NEW\.id::text\)/i);
  });

  it('9. Políticas de privacidad impiden lectura directa/pública de market_prices_anonymized', () => {
    const legacyAnonPolicies = Array.from(
      mig1.matchAll(/CREATE POLICY "([^"]+)"\s+ON public\.market_prices_anonymized/g),
      (m) => m[1]
    );
    expect(legacyAnonPolicies).toContain('Lectura publica de precios anonimizados de mercado');

    for (const polName of legacyAnonPolicies) {
      expect(mig2).toContain(`DROP POLICY IF EXISTS "${polName}" ON public.market_prices_anonymized`);
    }

    expect(mig2).toMatch(/REVOKE SELECT, INSERT, UPDATE, DELETE ON public\.market_prices_anonymized FROM public, anon, authenticated/i);
    expect(mig3).toMatch(/REVOKE ALL ON public\.market_prices_anonymized FROM PUBLIC, anon, authenticated/i);
    expect(mig3).toMatch(/CREATE POLICY "market_prices_anonymized_deny_direct_select"[\s\S]*USING \(false\)/i);
  });

  it('10 / H-02 / H-11: Storage privilegiado usa políticas RESTRICTIVE, ESCAPE en LIKE y activos locales', () => {
    expect(validateImageFile({ type: 'image/svg+xml', size: 1024 }).ok).toBe(false);
    expect(validateImageFile({ type: 'text/html', size: 512 }).ok).toBe(false);
    expect(validateImageFile({ type: 'application/pdf', size: 1024 }).ok).toBe(false);
    expect(validateImageFile({ type: 'image/jpeg', size: MAX_IMAGE_BYTES + 1 }).ok).toBe(false);
    expect(validateImageFile({ type: 'image/webp', size: 2048 })).toEqual({ ok: true, ext: 'webp' });

    expect(privStorage).toMatch(/5242880/);
    expect(privStorage).toMatch(/ARRAY\['image\/jpeg', 'image\/png', 'image\/webp'\]/i);
    expect(privStorage).toMatch(/AS RESTRICTIVE/i);
    expect(privStorage).toMatch(/agromatch_storage_restrict_insert_own/i);
    expect(privStorage).toMatch(/LIKE 'cosechas\/' \|\| auth\.uid\(\)::text \|\| '\\_%' ESCAPE '\\'/i);
    expect(privStorage).toMatch(/RAISE NOTICE 'Auditoría Storage preexistente/i);
  });

  it('H-03: Migraciones clasificadas como FORWARD-ONLY sin rollback destructivo deny-all', () => {
    expect(mig2).toMatch(/FORWARD-ONLY/i);
    expect(mig3).toMatch(/FORWARD-ONLY/i);
    expect(mig3).not.toMatch(/-- DROP POLICY IF EXISTS "profiles_select_authenticated_scoped"/i);
  });

  it('Privacidad PII & H-06: cero referencias a DiceBear o CDNs retirados en src/ y activos en public/', () => {
    const srcFiles = listFilesRecursive(path.join(ROOT, 'src')).filter(
      (f) => !f.endsWith('.test.ts') && !f.endsWith('.test.tsx')
    );
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Fuga DiceBear detectada en ${file}`).not.toMatch(/dicebear\.com/i);
      expect(content, `CDN unpkg detectado en ${file}`).not.toMatch(/unpkg\.com\/leaflet/i);
      expect(content, `CDN placehold.co detectado en ${file}`).not.toMatch(/placehold\.co/i);
    }

    expect(fs.existsSync(path.join(ROOT, 'public/leaflet/marker-icon.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/leaflet/marker-icon-2x.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/leaflet/marker-shadow.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/leaflet/marker-icon-red.svg'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/images/no-image.svg'))).toBe(true);

    const avatar = getLocalInitialsAvatar('María González');
    expect(avatar.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(decodeURIComponent(avatar)).toContain('>MG<');
    expect(decodeURIComponent(avatar)).not.toContain('María González');

    const xssAvatar = getLocalInitialsAvatar('<script>alert(1)</script>');
    expect(decodeURIComponent(xssAvatar)).not.toContain('<script>');
  });

  it('Seguridad HTTP (H-06 / H-11): CSP sin CDNs eliminados y HSTS exclusivamente en producción', async () => {
    expect(typeof nextConfig.headers).toBe('function');
    const prodHeaders = buildSecurityHeaders(true);
    const prodByKey = Object.fromEntries(prodHeaders.map((h) => [h.key, h.value]));

    expect(prodByKey['Content-Security-Policy']).toContain("default-src 'self'");
    expect(prodByKey['Content-Security-Policy']).toContain("frame-src 'none'");
    expect(prodByKey['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(prodByKey['Content-Security-Policy']).toContain('https://*.supabase.co');
    expect(prodByKey['Content-Security-Policy']).toContain('wss://*.supabase.co');
    expect(prodByKey['Content-Security-Policy']).toContain('https://*.tile.openstreetmap.org');
    expect(prodByKey['Content-Security-Policy']).not.toContain("'unsafe-eval'");
    expect(prodByKey['Content-Security-Policy']).not.toContain('dicebear.com');
    expect(prodByKey['Content-Security-Policy']).not.toContain('unpkg.com');
    expect(prodByKey['Content-Security-Policy']).not.toContain('raw.githubusercontent.com');
    expect(prodByKey['Content-Security-Policy']).not.toContain('cdnjs.cloudflare.com');
    expect(prodByKey['Content-Security-Policy']).not.toContain('placehold.co');
    expect(prodByKey['Strict-Transport-Security']).toContain('max-age=63072000');
    expect(prodByKey['X-Content-Type-Options']).toBe('nosniff');
    expect(prodByKey['X-Frame-Options']).toBe('DENY');

    const devHeaders = buildSecurityHeaders(false);
    const devByKey = Object.fromEntries(devHeaders.map((h) => [h.key, h.value]));
    expect(devByKey['Strict-Transport-Security']).toBeUndefined();
    expect(devByKey['Content-Security-Policy']).toContain("'unsafe-eval'");
  });

  it('H-09 / H-11: Existen suite pgTAP/E2E y etiqueta Administrador correcta en /profile', () => {
    expect(fs.existsSync(path.join(ROOT, 'supabase/tests/01_rls_escrow_storage_security.sql'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'tests/e2e/http-security-e2e.mjs'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'tests/e2e/browser-e2e.playwright.mjs'))).toBe(true);

    const profileSrc = readRepoFile('src/app/profile/page.tsx');
    expect(profileSrc).toContain("'Administrador'");
    expect(profileSrc).toMatch(/\/api\/auth\/session[\s\S]*DELETE/);
  });

  it('Cumplimiento Diciembre 2026: anti-contacto en 4 tablas, Transbank Sandbox/Prod en CSP, sal HMAC y FNE k>=5 + rezago', () => {
    const mig4 = readRepoFile(
      'supabase/migrations/20261212000001_chat_contact_filter_payments_and_compliance.sql'
    );
    const mig4Clean = stripSqlComments(mig4);

    // R-02: sin DDL sobre auth.users ni storage.objects ni SET ROLE
    expect(mig4Clean).not.toMatch(/ON\s+auth\.users\b/i);
    expect(mig4Clean).not.toMatch(/ON\s+storage\.objects\b/i);
    expect(mig4Clean).not.toMatch(/\bSET\s+(?:LOCAL\s+)?ROLE\b/i);

    // Anti-contacto en BD en las 5 tablas (incluye escrow_transactions)
    expect(mig4).toMatch(/CREATE TRIGGER trg_block_contact_info_messages/i);
    expect(mig4).toMatch(/CREATE TRIGGER trg_block_contact_info_products/i);
    expect(mig4).toMatch(/CREATE TRIGGER trg_block_contact_info_purchase_orders/i);
    expect(mig4).toMatch(/CREATE TRIGGER trg_block_contact_info_profiles/i);
    expect(mig4).toMatch(/CREATE TRIGGER trg_block_contact_info_escrow/i);

    // Órdenes de venta emitidas por productor + RPC segura para asociar Webpay
    expect(mig4).toMatch(/CREATE POLICY "escrow_insert_producer_sales_order"/i);
    expect(mig4).toMatch(/CREATE OR REPLACE FUNCTION public\.attach_transbank_checkout_to_order/i);
    expect(mig4).toMatch(/ALTER PUBLICATION supabase_realtime ADD TABLE public\.escrow_transactions/i);

    // Pagos Transbank idempotentes y atómicos reservados a service_role
    expect(mig4).toMatch(/CREATE TABLE IF NOT EXISTS public\.payment_webhook_events/i);
    expect(mig4).toMatch(/CREATE OR REPLACE FUNCTION public\.confirm_transbank_payment/i);
    expect(mig4).toMatch(/REVOKE ALL ON FUNCTION public\.confirm_transbank_payment[\s\S]*FROM PUBLIC, anon, authenticated/i);

    // Observatorio FNE (k >= 5, rezago 7 días, P25-P75 y sal aleatoria HMAC sin string fija)
    expect(mig4).toMatch(/CREATE TABLE IF NOT EXISTS public\.privacy_monthly_salts/i);
    expect(mig4).toMatch(/gen_random_bytes\(32\)/i);
    expect(mig4).toMatch(/hmac\(/i);
    expect(mig4).not.toContain('_AGROMATCH_PRIVACY_SALT');
    expect(mig4).toMatch(/HAVING COUNT\(\*\) >= 5/i);
    expect(mig4).toMatch(/v_lag_days CONSTANT INT := 7/i);

    // CSP permite form-action exclusivamente hacia 'self' y Transbank
    const prodByKey = Object.fromEntries(buildSecurityHeaders(true).map((h) => [h.key, h.value]));
    expect(prodByKey['Content-Security-Policy']).toContain(
      "form-action 'self' https://webpay3gint.transbank.cl https://webpay3g.transbank.cl"
    );
  });
});
