"use client";

import { useState } from 'react';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { validateSalesOrderInput } from '@/lib/validations';
import { calculateCheckoutBreakdown, TRANSBANK_MIN_AMOUNT_CLP } from '@/lib/transbank';

export interface ProducerProductOption {
  id: string;
  name: string;
  price_per_kg: number;
  stock_kg: number;
}

interface SalesOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  producerId: string;
  buyerId: string;
  buyerName: string;
  purchaseOrderId?: string;
  defaultCropName?: string;
  defaultQuantityKg?: number;
  defaultPricePerKg?: number;
  maxRequestedKg?: number | null;
  maxRequestedReason?: string;
  producerProducts?: ProducerProductOption[];
  chatId?: string | null;
  onSuccess?: () => void;
}

const NUBLE_COMMUNES = [
  'Chillán',
  'San Carlos',
  'Bulnes',
  'Coihueco',
  'Coelemu',
  'Quillón',
  'Yungay',
  'San Nicolás',
  'El Carmen',
  'Pinto',
];

export default function SalesOrderModal({
  isOpen,
  onClose,
  producerId,
  buyerId,
  buyerName,
  purchaseOrderId,
  defaultCropName = '',
  defaultQuantityKg = 50,
  defaultPricePerKg = 0,
  maxRequestedKg = null,
  maxRequestedReason,
  producerProducts = [],
  chatId = null,
  onSuccess,
}: SalesOrderModalProps) {
  const initialQty =
    typeof maxRequestedKg === 'number' && maxRequestedKg > 0
      ? Math.min(defaultQuantityKg > 0 ? defaultQuantityKg : maxRequestedKg, maxRequestedKg)
      : defaultQuantityKg > 0
        ? defaultQuantityKg
        : 50;
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [cropName, setCropName] = useState<string>(defaultCropName);
  const [quantity, setQuantity] = useState<string>(String(initialQty));
  const [pricePerKg, setPricePerKg] = useState<string>(
    defaultPricePerKg > 0 ? String(defaultPricePerKg) : ''
  );
  const [commune, setCommune] = useState<string>('Chillán');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedProduct = producerProducts.find((p) => p.id === selectedProductId) || null;
  const effectiveMaxKg = (() => {
    const caps: number[] = [];
    if (typeof maxRequestedKg === 'number' && maxRequestedKg > 0) caps.push(maxRequestedKg);
    if (selectedProduct && selectedProduct.stock_kg > 0) caps.push(selectedProduct.stock_kg);
    return caps.length > 0 ? Math.min(...caps) : undefined;
  })();
  const qtyNum = parseFloat(quantity) || 0;
  const priceNum = parseFloat(pricePerKg) || 0;
  const breakdown = calculateCheckoutBreakdown(qtyNum, priceNum);

  const handleProductChange = (nextId: string) => {
    setSelectedProductId(nextId);
    const prod = producerProducts.find((p) => p.id === nextId);
    if (prod) {
      setCropName(prod.name);
      setPricePerKg(String(prod.price_per_kg));
      if (prod.stock_kg > 0 && qtyNum > prod.stock_kg) {
        setQuantity(String(prod.stock_kg));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!producerId || !buyerId || producerId === buyerId) {
      setErrorMsg('No puedes emitir una orden de venta para tu propia cuenta.');
      return;
    }

    const validation = validateSalesOrderInput({
      cropName,
      quantityKg: quantity,
      pricePerKg,
      commune,
    });
    if (!validation.ok) {
      setErrorMsg(validation.error);
      return;
    }

    if (typeof maxRequestedKg === 'number' && maxRequestedKg > 0 && validation.data.quantity_units > maxRequestedKg) {
      setErrorMsg(
        `No puedes ofrecer más de ${maxRequestedKg} kg (límite de la petición del cliente${maxRequestedReason ? `: ${maxRequestedReason}` : ''}).`
      );
      return;
    }

    if (selectedProduct && validation.data.quantity_units > selectedProduct.stock_kg) {
      setErrorMsg(
        `La cantidad supera el stock disponible de tu cosecha (${selectedProduct.stock_kg} kg).`
      );
      return;
    }

    const finalBreakdown = calculateCheckoutBreakdown(
      validation.data.quantity_units,
      validation.data.price_per_unit
    );
    if (finalBreakdown.totalBuyerClp < TRANSBANK_MIN_AMOUNT_CLP) {
      setErrorMsg(`El monto total mínimo es de $${TRANSBANK_MIN_AMOUNT_CLP} CLP.`);
      return;
    }

    setIsSubmitting(true);

    try {
      const { error: insertError } = await supabase.from('escrow_transactions').insert([
        {
          product_id: selectedProduct?.id || null,
          purchase_order_id: purchaseOrderId || null,
          buyer_id: buyerId,
          producer_id: producerId,
          initiated_by: 'producer',
          crop_type: validation.data.crop_type,
          quality_grade: 'Primera',
          unit: '$/kg',
          quantity_units: validation.data.quantity_units,
          price_per_unit: validation.data.price_per_unit,
          commune: validation.data.commune,
          region: 'Ñuble',
          status: 'pending',
          consent_anonymized_stats: false,
          platform_fee_rate: finalBreakdown.platformFeeRate,
          platform_fee_clp: finalBreakdown.platformFeeNetClp,
          platform_fee_iva_clp: finalBreakdown.platformFeeIvaClp,
          net_producer_clp: finalBreakdown.netProducerClp,
        },
      ]);

      if (insertError) {
        if (
          insertError.code === '42P01' ||
          insertError.code === 'PGRST205' ||
          insertError.code === '42703' ||
          insertError.code === '42501'
        ) {
          throw new Error(
            `Falta aplicar el script SQL en Supabase (${insertError.code}: ${insertError.message}). Ejecuta supabase/APLICAR_EN_SUPABASE_SQL_EDITOR.sql en SQL Editor.`
          );
        }
        throw insertError;
      }

      // Notificar automáticamente al cliente dentro del chat (creando la sala si no existe)
      let targetChatId = chatId;
      if (!targetChatId) {
        const { data: existingChat } = await supabase
          .from('chats')
          .select('id')
          .eq('producer_id', producerId)
          .eq('client_id', buyerId)
          .limit(1)
          .maybeSingle();

        if (existingChat?.id) {
          targetChatId = existingChat.id;
        } else {
          const { data: createdChat } = await supabase
            .from('chats')
            .insert([
              {
                producer_id: producerId,
                client_id: buyerId,
                ...(selectedProduct ? { product_id: selectedProduct.id } : {}),
              },
            ])
            .select('id')
            .maybeSingle();
          targetChatId = createdChat?.id ?? null;
        }
      }

      if (targetChatId) {
        const summaryMsg = `Orden de Venta generada: ${validation.data.quantity_units} kg de ${validation.data.crop_type} a $${validation.data.price_per_unit.toLocaleString('es-CL')}/kg (Total $${finalBreakdown.totalBuyerClp.toLocaleString('es-CL')} CLP). Puedes revisarla y pagarla con Webpay desde tu Panel o en este chat.`;
        await supabase.from('messages').insert({
          chat_id: targetChatId,
          sender_id: producerId,
          content: summaryMsg,
        });
      }

      alert(`¡Orden de Venta enviada a ${buyerName}! Ya aparece disponible en su panel y en el chat.`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error('Error generando orden de venta:', err);
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible generar la orden de venta.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🧾</span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Generar Orden de Venta</h2>
              <p className="text-xs text-slate-500">
                Para el cliente: <strong className="text-slate-700">{buyerName}</strong>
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {producerProducts.length > 0 && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Vincular a una de mis cosechas (opcional)
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              >
                <option value="">-- Oferta personalizada sin vincular lote --</option>
                {producerProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {p.stock_kg} kg · ${Number(p.price_per_kg).toLocaleString('es-CL')}/kg)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Producto / Cultivo ofrecido
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder="Ej: Tomates Larga Vida Primera"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Cantidad ofrecida (kg)
              </label>
              <input
                type="number"
                min="1"
                max={effectiveMaxKg}
                step="any"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              {typeof maxRequestedKg === 'number' && maxRequestedKg > 0 && (
                <p className="mt-1 text-[10px] font-semibold text-blue-700">
                  Tope solicitado por el cliente: máx. {maxRequestedKg} kg
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Tu precio ($/kg)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-emerald-700 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Comuna de origen / despacho (Ñuble)
            </label>
            <select
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
            >
              {NUBLE_COMMUNES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total que pagará el cliente:</span>
              <span className="text-base font-black text-slate-900">
                ${breakdown.totalBuyerClp.toLocaleString('es-CL')} CLP
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Comisión AgroMatch (3,5 % + IVA):</span>
              <span>-${breakdown.platformFeeTotalClp.toLocaleString('es-CL')} CLP</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-xs font-bold text-emerald-700">
              <span>Liquidación neta estimada productor:</span>
              <span>${breakdown.netProducerClp.toLocaleString('es-CL')} CLP</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`rounded-xl px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-all ${
                isSubmitting
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99]'
              }`}
            >
              {isSubmitting ? 'Enviando orden...' : 'Enviar Orden de Venta al Cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
