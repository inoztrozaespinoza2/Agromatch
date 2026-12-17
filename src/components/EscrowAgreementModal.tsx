"use client";

import { useState } from 'react';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { calculateCheckoutBreakdown, TRANSBANK_MIN_AMOUNT_CLP } from '@/lib/transbank';

interface EscrowAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingOrderId?: string;
  existingOrderFixedQty?: number;
  initiatedByProducer?: boolean;
  productId?: string;
  cropName: string;
  defaultPricePerKg?: number;
  availableStockKg?: number;
  producerId: string;
  buyerId: string;
  onSuccess?: () => void;
}

function submitTransbankForm(url: string, token: string) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = url;
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = 'token_ws';
  input.value = token;
  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
}

export default function EscrowAgreementModal({
  isOpen,
  onClose,
  existingOrderId,
  existingOrderFixedQty,
  initiatedByProducer = false,
  productId,
  cropName,
  defaultPricePerKg = 0,
  availableStockKg,
  producerId,
  buyerId,
  onSuccess,
}: EscrowAgreementModalProps) {
  const [quantityInput, setQuantityInput] = useState<string | null>(null);
  const [pricePerUnit, setPricePerUnit] = useState<string>(
    defaultPricePerKg > 0 ? String(defaultPricePerKg) : ''
  );
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);
  const [legalConsent, setLegalConsent] = useState<boolean>(false);
  const [showSandboxCards, setShowSandboxCards] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittingMode, setSubmittingMode] = useState<'webpay' | 'agreement' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const isExistingSalesOrder = Boolean(existingOrderId);
  const defaultQuantity =
    isExistingSalesOrder && typeof existingOrderFixedQty === 'number' && existingOrderFixedQty > 0
      ? String(existingOrderFixedQty)
      : typeof availableStockKg === 'number' && availableStockKg > 0
        ? String(Math.min(10, availableStockKg))
        : '10';
  const quantity = isExistingSalesOrder ? defaultQuantity : (quantityInput ?? defaultQuantity);

  const hasAuthoritativePrice = Boolean(
    (isExistingSalesOrder || productId) && defaultPricePerKg > 0
  );
  const displayedPrice = hasAuthoritativePrice ? String(defaultPricePerKg) : pricePerUnit;
  const qtyNum = parseFloat(quantity) || 0;
  const priceNum = hasAuthoritativePrice ? defaultPricePerKg : (parseFloat(pricePerUnit) || 0);
  const breakdown = calculateCheckoutBreakdown(qtyNum, priceNum);

  const validateCommon = (): string | null => {
    if (!buyerId || !producerId || buyerId === producerId) {
      return 'No puedes formalizar una compra contigo mismo.';
    }
    if (qtyNum <= 0 || priceNum <= 0) {
      return 'La cantidad y el precio deben ser valores positivos mayores a 0.';
    }
    if (typeof availableStockKg === 'number' && qtyNum > availableStockKg) {
      return `La cantidad solicitada supera el stock disponible (${availableStockKg} kg).`;
    }
    if (!acceptedTerms) {
      return 'Debes aceptar los Términos de Compra y la exclusión de retracto para bienes perecibles (DS N.° 6/2021).';
    }
    return null;
  };

  const handleWebpayCheckout = async () => {
    setErrorMsg(null);
    const commonError = validateCommon();
    if (commonError) {
      setErrorMsg(commonError);
      return;
    }
    if (!isExistingSalesOrder && !productId) {
      setErrorMsg('Esta conversación no está asociada a una cosecha con catálogo activo ni a una orden de venta.');
      return;
    }
    if (breakdown.totalBuyerClp < TRANSBANK_MIN_AMOUNT_CLP) {
      setErrorMsg(`El monto mínimo para Webpay Plus es de $${TRANSBANK_MIN_AMOUNT_CLP} CLP.`);
      return;
    }

    setIsSubmitting(true);
    setSubmittingMode('webpay');

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Tu sesión expiró. Vuelve a iniciar sesión para pagar.');
      }

      const payloadBody = isExistingSalesOrder
        ? {
            orderId: existingOrderId,
            acceptedTerms: true,
            consentAnonymizedStats: legalConsent,
          }
        : {
            productId,
            quantityKg: qtyNum,
            acceptedTerms: true,
            consentAnonymizedStats: legalConsent,
          };

      const response = await fetch('/api/payments/transbank/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payloadBody),
      });

      const rawText = await response.text();
      let data: {
        ok?: boolean;
        error?: string;
        url?: string;
        token?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          `El servidor devolvió una respuesta no JSON (HTTP ${response.status}). Si acabas de actualizar el código, reinicia 'npm run dev' y vuelve a intentar.`
        );
      }

      if (!response.ok || !data.ok || !data.url || !data.token) {
        throw new Error(data.error || 'No fue posible iniciar el pago en Transbank Webpay Sandbox.');
      }

      submitTransbankForm(data.url, data.token);
    } catch (err: unknown) {
      console.error('Error iniciando Transbank Webpay Sandbox:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Error al iniciar la pasarela de pago.');
      setIsSubmitting(false);
      setSubmittingMode(null);
    }
  };

  const handlePendingAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const commonError = validateCommon();
    if (commonError) {
      setErrorMsg(commonError);
      return;
    }

    setIsSubmitting(true);
    setSubmittingMode('agreement');

    try {
      const { error } = await supabase.from('escrow_transactions').insert([
        {
          product_id: productId || null,
          buyer_id: buyerId,
          producer_id: producerId,
          crop_type: cropName.trim(),
          quality_grade: 'Primera',
          unit: '$/kg',
          quantity_units: qtyNum,
          price_per_unit: priceNum,
          region: 'Ñuble',
          status: 'pending',
          consent_anonymized_stats: legalConsent,
        },
      ]);

      if (error) {
        throw error;
      }

      alert('¡Acuerdo comercial registrado en estado pendiente! Puedes revisarlo en tu Panel.');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error('Error al registrar acuerdo comercial:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Error al procesar el acuerdo.');
    } finally {
      setIsSubmitting(false);
      setSubmittingMode(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">💳</span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isExistingSalesOrder
                  ? initiatedByProducer
                    ? 'Pagar Orden de Venta del Productor'
                    : 'Completar Pago de Orden Pendiente'
                  : 'Comprar en AgroMatch'}
              </h2>
              <p className="text-xs text-slate-500">
                Checkout protegido · Transbank Webpay Plus (Ambiente Sandbox de Pruebas)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handlePendingAgreement} className="mt-4 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Cultivo / Cosecha
              </span>
              <span className="text-sm font-bold text-slate-900">{cropName}</span>
            </div>
            {typeof availableStockKg === 'number' && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                Stock: {availableStockKg} kg
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Cantidad (kg)
              </label>
              <input
                type="number"
                min="1"
                max={typeof availableStockKg === 'number' ? availableStockKg : undefined}
                step="any"
                readOnly={isExistingSalesOrder}
                value={quantity}
                onChange={(e) => setQuantityInput(e.target.value)}
                required
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm font-bold focus:outline-hidden ${
                  isExistingSalesOrder
                    ? 'border-slate-200 bg-slate-100 text-slate-700'
                    : 'border-slate-300 text-slate-900 focus:border-green-500'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Precio ($/kg)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                readOnly={hasAuthoritativePrice}
                value={displayedPrice}
                onChange={(e) => setPricePerUnit(e.target.value)}
                required
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm font-bold focus:outline-hidden ${
                  hasAuthoritativePrice
                    ? 'border-slate-200 bg-slate-100 text-slate-700'
                    : 'border-slate-300 text-green-700 focus:border-green-500'
                }`}
              />
              {hasAuthoritativePrice && (
                <p className="mt-0.5 text-[10px] text-slate-400">
                  {isExistingSalesOrder ? 'Precio fijado en orden de venta' : 'Precio verificado del catálogo'}
                </p>
              )}
            </div>
          </div>

          {/* DESGLOSE TRANSPARENTE (DS N.° 6/2021) */}
          <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Subtotal cosecha ({qtyNum} kg × ${priceNum.toLocaleString('es-CL')}):</span>
              <span className="font-bold text-slate-900">${breakdown.subtotalClp.toLocaleString('es-CL')} CLP</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Comisión plataforma (3,5 % + IVA, descontada al productor):</span>
              <span>${breakdown.platformFeeTotalClp.toLocaleString('es-CL')} CLP</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm">
              <span className="font-bold text-slate-700">Total a pagar por el comprador:</span>
              <span className="text-lg font-black text-emerald-700">
                ${breakdown.totalBuyerClp.toLocaleString('es-CL')} CLP
              </span>
            </div>
            <p className="pt-1 text-[11px] leading-snug text-slate-500">
              🧪 <strong>Modo Sandbox Transbank:</strong> En esta fase de pruebas se opera contra <code>webpay3gint.transbank.cl</code> sin cobros reales. En producción operará con pasarela regulada (sin custodia directa de fondos, Art. 39 Ley General de Bancos).
            </p>
          </div>

          {/* AVISO OBLIGATORIO BIENES PERECIBLES Y T&C (LEY 19.496 / DS N.° 6/2021) */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 rounded border-amber-400 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="leading-relaxed">
                <strong>(Obligatorio)</strong> Acepto los Términos de Compra y tomo conocimiento de que los productos agrícolas frescos son <strong>bienes perecibles excluidos del derecho a retracto de 10 días</strong> (Art. 3° bis letra b, Ley N.° 19.496 y DS N.° 6/2021).
              </span>
            </label>
          </div>

          {/* CLÁUSULA LEGAL OPCIONAL OBSERVATORIO HISTÓRICO (LEY 19.628 / LEY 21.719 / DL 211) */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={legalConsent}
                onChange={(e) => setLegalConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-[11px] leading-relaxed text-slate-700 font-medium">
                <span className="font-bold text-blue-900">(Opcional)</span> Autorizo aportar el precio disociado de esta transacción al Observatorio Referencial Histórico (rezago ≥ 7 días, k ≥ 5 productores, conforme a DL N.° 211 y Ley N.° 19.628 / Ley N.° 21.719). Si no marcas esta opción, tu compra será 100 % privada.
              </span>
            </label>
          </div>

          {/* AYUDA TARJETA DE PRUEBA SANDBOX TRANSBANK */}
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600">
            <button
              type="button"
              onClick={() => setShowSandboxCards((prev) => !prev)}
              className="flex w-full items-center justify-between font-bold text-slate-700"
            >
              <span>🧪 Ver tarjeta de prueba oficial Transbank Sandbox</span>
              <span>{showSandboxCards ? '▲' : '▼'}</span>
            </button>
            {showSandboxCards && (
              <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 font-mono text-[11px] text-slate-700">
                <p><strong>Aprobada:</strong> 4051 8856 0044 6623 · Exp: 12/28 · CVV: 123</p>
                <p><strong>Rechazada:</strong> 5186 0595 5959 0568 · Exp: 12/28 · CVV: 123</p>
                <p><strong>Auth Banco:</strong> RUT 11.111.111-1 · Clave 123</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-2">
            {(isExistingSalesOrder || productId) && (
              <button
                type="button"
                onClick={handleWebpayCheckout}
                disabled={isSubmitting}
                className={`w-full rounded-xl px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-all ${
                  isSubmitting
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99]'
                }`}
              >
                {submittingMode === 'webpay'
                  ? 'Conectando con Transbank Sandbox...'
                  : 'Pagar con Transbank Webpay Plus (Sandbox)'}
              </button>
            )}

            <div className="flex items-center justify-between gap-2">
              {!isExistingSalesOrder && (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {submittingMode === 'agreement'
                    ? 'Registrando...'
                    : 'Solo registrar acuerdo pendiente'}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 ${
                  isExistingSalesOrder ? 'w-full' : ''
                }`}
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
