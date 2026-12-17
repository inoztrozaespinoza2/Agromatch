import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import { createServiceRoleClient, isValidUuid } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

interface PaymentResultPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

interface VerifiedOrderRecord {
  id: string;
  crop_type: string;
  quantity_units: number;
  total_amount: number;
  status: string;
  buy_order: string | null;
  payment_status: string | null;
  authorization_code: string | null;
  card_last4: string | null;
  payment_type_code: string | null;
  payment_environment: string | null;
}

function pickParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  VD: 'Redcompra / Débito',
  VN: 'Crédito (sin cuotas)',
  VC: 'Crédito (cuotas normales)',
  SI: '3 cuotas sin interés',
  S2: '2 cuotas sin interés',
  NC: 'N cuotas sin interés',
  VP: 'Tarjeta Prepago',
};

export default async function PaymentResultPage({ searchParams }: PaymentResultPageProps) {
  const params = await searchParams;
  const rawStatus = pickParam(params.status) || 'invalid';
  const orderId = pickParam(params.order_id);
  const rawBuyOrder = pickParam(params.buy_order);
  const responseCode = pickParam(params.code);
  const dbWarn = pickParam(params.db_warn);

  // Verificación autoritativa en servidor: NUNCA confiar en montos ni códigos de autorización desde la URL
  let verifiedOrder: VerifiedOrderRecord | null = null;
  if (isValidUuid(orderId)) {
    const serviceClient = createServiceRoleClient();
    if (serviceClient) {
      const { data } = await serviceClient
        .from('escrow_transactions')
        .select(
          'id, crop_type, quantity_units, total_amount, status, buy_order, payment_status, authorization_code, card_last4, payment_type_code, payment_environment'
        )
        .eq('id', orderId)
        .maybeSingle();

      if (data) {
        verifiedOrder = data as VerifiedOrderRecord;
      }
    }
  }

  const isDbVerifiedAuthorized = Boolean(
    verifiedOrder &&
      verifiedOrder.payment_status === 'AUTHORIZED' &&
      ['funds_held', 'in_transit', 'delivered', 'completed'].includes(verifiedOrder.status)
  );

  // Si la URL intenta afirmar status=authorized pero no hay respaldo verificado en BD, bloquear falsificación visual
  const isUnverifiedAuthAttempt = rawStatus === 'authorized' && !isDbVerifiedAuthorized;
  const isAuthorized = isDbVerifiedAuthorized;
  const isAborted = rawStatus === 'aborted';
  const isTimeout = rawStatus === 'timeout';
  const isRejected = rawStatus === 'rejected';

  const buyOrder = verifiedOrder?.buy_order || (!isUnverifiedAuthAttempt ? rawBuyOrder : '');
  const authCode = verifiedOrder?.authorization_code || '';
  const amountValue = verifiedOrder ? Number(verifiedOrder.total_amount) : NaN;
  const cardLast4 = verifiedOrder?.card_last4 || '';
  const paymentTypeCode = verifiedOrder?.payment_type_code || '';
  const env = verifiedOrder?.payment_environment || 'integration';

  const statusConfig = isAuthorized
    ? {
        icon: '✅',
        title: 'Pago Autorizado y Verificado',
        subtitle:
          'La transacción fue aprobada por Transbank Webpay Plus y verificada en la base de datos de AgroMatch.',
        headerClass: 'bg-gradient-to-r from-emerald-700 to-green-600 text-white',
      }
    : isAborted
      ? {
          icon: '↩️',
          title: 'Compra Anulada por el Usuario',
          subtitle: 'Cancelaste el proceso en el formulario de Webpay. No se realizó ningún cargo.',
          headerClass: 'bg-slate-800 text-white',
        }
      : isTimeout
        ? {
            icon: '⏱️',
            title: 'Sesión de Pago Expirada',
            subtitle:
              'El formulario de Webpay superó el tiempo límite (10 minutos en Sandbox). No se realizó ningún cargo.',
            headerClass: 'bg-slate-800 text-white',
          }
        : isRejected
          ? {
              icon: '❌',
              title: 'Pago Rechazado por el Emisor',
              subtitle: `La entidad financiera rechazó el cobro${responseCode ? ` (código ${responseCode})` : ''}. Intenta con otro medio de pago.`,
              headerClass: 'bg-red-700 text-white',
            }
          : isUnverifiedAuthAttempt
            ? {
                icon: '🛡️',
                title: 'Comprobante No Verificable',
                subtitle:
                  'No fue posible confirmar esta orden en la base de datos. Revisa el estado oficial directamente en tu Panel de Compras.',
                headerClass: 'bg-amber-700 text-white',
              }
            : {
                icon: '⚠️',
                title: 'No se pudo verificar el retorno de pago',
                subtitle:
                  'Faltan parámetros válidos o hubo un error temporal de comunicación con Transbank.',
                headerClass: 'bg-slate-800 text-white',
              };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      <Sidebar />
      <main className="flex-1 p-4 sm:ml-64 sm:p-8">
        <div className="mx-auto max-w-xl">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
            <div className={`p-6 ${statusConfig.headerClass}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-3xl">{statusConfig.icon}</span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  {env === 'production' ? 'Transbank Producción' : 'Transbank Webpay Sandbox'}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold">{statusConfig.title}</h1>
              <p className="mt-1 text-sm opacity-90">{statusConfig.subtitle}</p>
            </div>

            <div className="space-y-4 p-6">
              {env !== 'production' && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                  🧪 <strong>Ambiente de Pruebas (Transbank Sandbox):</strong> Esta operación corresponde a una prueba técnica con tarjeta de integración y no involucra cargos bancarios reales.
                </div>
              )}

              {dbWarn && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  ⚠️ Transbank respondió en Sandbox, pero la confirmación automática en Supabase requiere tener configurada <code>SUPABASE_SERVICE_ROLE_KEY</code> y las migraciones SQL aplicadas.
                </div>
              )}

              {(buyOrder || isAuthorized) && (
                <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm">
                  {verifiedOrder && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-slate-500">Cosecha</dt>
                      <dd className="font-bold text-slate-900">
                        {verifiedOrder.crop_type} ({verifiedOrder.quantity_units} kg)
                      </dd>
                    </div>
                  )}
                  {buyOrder && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-slate-500">Orden de Compra</dt>
                      <dd className="font-mono font-bold text-slate-900">{buyOrder}</dd>
                    </div>
                  )}
                  {isAuthorized && Number.isFinite(amountValue) && amountValue > 0 && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-slate-500">Monto Verificado</dt>
                      <dd className="text-base font-black text-emerald-700">
                        ${amountValue.toLocaleString('es-CL')} CLP
                      </dd>
                    </div>
                  )}
                  {isAuthorized && authCode && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-slate-500">Código de Autorización</dt>
                      <dd className="font-mono font-bold text-slate-900">{authCode}</dd>
                    </div>
                  )}
                  {isAuthorized && paymentTypeCode && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-slate-500">Tipo de Pago</dt>
                      <dd className="font-semibold text-slate-800">
                        {PAYMENT_TYPE_LABELS[paymentTypeCode] || paymentTypeCode}
                      </dd>
                    </div>
                  )}
                  {isAuthorized && cardLast4 && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-slate-500">Tarjeta</dt>
                      <dd className="font-mono font-semibold text-slate-800">•••• {cardLast4}</dd>
                    </div>
                  )}
                </dl>
              )}

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Link
                  href="/dashboard"
                  className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  Ver mis compras en el Panel
                </Link>
                <Link
                  href="/"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Volver al Catálogo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
