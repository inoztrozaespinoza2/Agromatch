"use client";

import { useState } from 'react';
import { supabase } from '@/infrastructure/database/supabaseClient';

interface EscrowAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId?: string;
  cropName: string;
  defaultPricePerKg?: number;
  producerId: string;
  buyerId: string;
  onSuccess?: () => void;
}

export default function EscrowAgreementModal({
  isOpen,
  onClose,
  productId,
  cropName,
  defaultPricePerKg = 0,
  producerId,
  buyerId,
  onSuccess,
}: EscrowAgreementModalProps) {
  const [quantity, setQuantity] = useState<string>('100');
  const [pricePerUnit, setPricePerUnit] = useState<string>(String(defaultPricePerKg || ''));
  const [legalConsent, setLegalConsent] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const qtyNum = parseFloat(quantity) || 0;
  const priceNum = parseFloat(pricePerUnit) || 0;
  const totalAmount = qtyNum * priceNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);



    if (!buyerId || !producerId || buyerId === producerId) {
      setErrorMsg("No puedes formalizar un acuerdo comercial contigo mismo.");
      return;
    }

    if (qtyNum <= 0 || priceNum <= 0) {
      setErrorMsg("La cantidad y el precio deben ser valores positivos mayores a 0.");
      return;
    }

    setIsSubmitting(true);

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

      alert("¡Acuerdo comercial registrado en estado pendiente! Aún no existe retención ni custodia financiera activa.");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Error al iniciar transacción Escrow:", err);
      setErrorMsg(err instanceof Error ? err.message : "Error al procesar el acuerdo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🛡️</span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Registrar Acuerdo Comercial</h2>
              <p className="text-xs text-slate-500">Región de Ñuble — Registro Preliminar B2B (sin custodia financiera)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Cultivo / Cosecha</label>
            <input
              type="text"
              readOnly
              value={cropName}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Cantidad (kg)</label>
              <input
                type="number"
                min="1"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 focus:border-green-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Precio Acordado ($/kg)</label>
              <input
                type="number"
                min="1"
                step="any"
                value={pricePerUnit}
                onChange={(e) => setPricePerUnit(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-green-700 focus:border-green-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Total estimado del acuerdo:</span>
              <span className="text-lg font-black text-slate-900">${totalAmount.toLocaleString('es-CL')}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Este registro guarda los términos acordados en estado pendiente. AgroMatch no realiza retención ni custodia directa de fondos en esta versión.
            </p>
          </div>

          {/* CLÁUSULA LEGAL LEY 21.719 */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={legalConsent}
                onChange={(e) => setLegalConsent(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-xs leading-relaxed text-slate-700 font-medium">
                <span className="font-bold text-blue-900">(Opcional)</span> Autorizo el uso anonimizado del precio de esta transacción para fines estadísticos de la plataforma AgroMatch, conforme a la normativa de protección de datos (Ley 21.719). Ningún dato personal o de ubicación exacta será expuesto. Si no lo autorizas, tu transacción se completará de forma 100% privada sin alimentar la pizarra pública.
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`rounded-lg px-5 py-2 text-sm font-bold text-white shadow-sm transition-all ${
                isSubmitting
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-green-600 hover:bg-green-700 active:scale-95'
              }`}
            >
              {isSubmitting ? 'Procesando...' : 'Registrar Acuerdo Comercial'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
