"use client";

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { extractRequestedKgFromMessages, validateChatMessage } from '@/lib/validations';
import { getLocalInitialsAvatar } from '@/lib/avatar';
import EscrowAgreementModal from '@/components/EscrowAgreementModal';
import SalesOrderModal, { type ProducerProductOption } from '@/components/SalesOrderModal';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { RealtimeChannel } from '@supabase/supabase-js';

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

interface PendingSalesOrderSummary {
  id: string;
  product_id: string | null;
  crop_type: string;
  quantity_units: number;
  price_per_unit: number;
  total_amount: number;
}

export default function ChatWidget() {
  const searchParams = useSearchParams();
  
  const productId = searchParams.get('chat'); 
  const directChatId = searchParams.get('chatId'); 

  const [userId, setUserId] = useState<string | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  
  // NUEVOS ESTADOS: Separados para armar el diseño exacto que pediste
  const [otherPersonName, setOtherPersonName] = useState('Cargando...');
  const [otherPersonAvatar, setOtherPersonAvatar] = useState('');
  const [activeProductId, setActiveProductId] = useState<string | undefined>(undefined);
  const [productName, setProductName] = useState('');
  const [productPricePerKg, setProductPricePerKg] = useState<number>(0);
  const [productStockKg, setProductStockKg] = useState<number | undefined>(undefined);
  const [producerId, setProducerId] = useState('');
  const [buyerId, setBuyerId] = useState('');
  const [isEscrowOpen, setIsEscrowOpen] = useState(false);
  const [isSalesOrderOpen, setIsSalesOrderOpen] = useState(false);
  const [selectedOrderToPay, setSelectedOrderToPay] = useState<PendingSalesOrderSummary | null>(null);
  const [pendingSalesOrder, setPendingSalesOrder] = useState<PendingSalesOrderSummary | null>(null);
  const [myProducerProducts, setMyProducerProducts] = useState<ProducerProductOption[]>([]);
  const [chatWarning, setChatWarning] = useState<string | null>(null);
  const [hasPaidOrder, setHasPaidOrder] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!productId && !directChatId) return;

    let isActive = true; 
    let activeChannel: RealtimeChannel | null = null;
    let ordersChannel: RealtimeChannel | null = null;

    const refreshOrdersForPair = async (bId: string, pId: string) => {
      const { data: relatedOrders } = await supabase
        .from('escrow_transactions')
        .select('id, product_id, crop_type, quantity_units, price_per_unit, total_amount, status, initiated_by')
        .eq('buyer_id', bId)
        .eq('producer_id', pId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!isActive || !relatedOrders) return;

      const paid = relatedOrders.some((o) =>
        ['funds_held', 'in_transit', 'delivered', 'completed'].includes(o.status)
      );
      setHasPaidOrder(paid);

      const pendingFromProducer = relatedOrders.find(
        (o) => o.status === 'pending' && o.initiated_by === 'producer'
      );
      setPendingSalesOrder(
        pendingFromProducer
          ? {
              id: pendingFromProducer.id,
              product_id: pendingFromProducer.product_id ?? null,
              crop_type: pendingFromProducer.crop_type,
              quantity_units: Number(pendingFromProducer.quantity_units),
              price_per_unit: Number(pendingFromProducer.price_per_unit),
              total_amount: Number(pendingFromProducer.total_amount),
            }
          : null
      );
    };

    const initChat = async () => {
      setMessages([]);
      setPendingSalesOrder(null);
      setHasPaidOrder(false);
      setChatWarning(null);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !isActive) return;
      setUserId(session.user.id);

      let currentChatId = directChatId;
      let resolvedProducerId = '';
      let resolvedBuyerId = '';

      // === 1. LÓGICA DEL COMPRADOR (Marketplace) ===
      if (productId && !directChatId) {
        const { data: product } = await supabase
          .from('products')
          .select('id, name, producer_id, price_per_kg, stock_kg')
          .eq('id', productId)
          .single();
        
        if (product) {
          setActiveProductId(product.id);
          setProductName(product.name);
          setProductPricePerKg(Number(product.price_per_kg) || 0);
          setProductStockKg(typeof product.stock_kg === 'number' ? product.stock_kg : Number(product.stock_kg) || 0);
          setProducerId(product.producer_id);
          setBuyerId(session.user.id);
          resolvedProducerId = product.producer_id;
          resolvedBuyerId = session.user.id;

          // Buscamos el perfil del productor (vendedor)
          const { data: producerProfile } = await supabase
            .from('profiles')
            .select('full_name, avatar_url')
            .eq('id', product.producer_id)
            .single();

          if (producerProfile) {
            setOtherPersonName(producerProfile.full_name || 'Productor');
            setOtherPersonAvatar(producerProfile.avatar_url || '');
          }

          if (product.producer_id === session.user.id) {
            alert("No puedes iniciar un chat para comprar tu propia cosecha 😅");
            return;
          }
        }

        const { data: existingChat } = await supabase
          .from('chats')
          .select('id')
          .eq('product_id', productId)
          .eq('client_id', session.user.id)
          .maybeSingle();

        if (existingChat) {
          currentChatId = existingChat.id;
        } else if (product) {
          const { data: newChat, error: insertErr } = await supabase
            .from('chats')
            .insert({ product_id: productId, client_id: session.user.id, producer_id: product.producer_id })
            .select().maybeSingle();

          if (insertErr) {
            if (insertErr.message.includes('duplicate key')) {
              const { data: retryChat } = await supabase
                .from('chats')
                .select('id')
                .eq('product_id', productId)
                .eq('client_id', session.user.id)
                .single();
              if (retryChat) currentChatId = retryChat.id;
            } else {
              alert("⚠️ Error al crear la sala: " + insertErr.message);
            }
          } else if (newChat) {
            currentChatId = newChat.id;
          }
        }
      }

      // === 2. LÓGICA DEL PANEL (Vendedor o Comprador revisando mensajes) ===
      if (directChatId) {
        const { data: chatInfo } = await supabase
          .from('chats')
          .select(`
            product_id,
            producer_id,
            client_id,
            products(id, name, price_per_kg, stock_kg),
            client:profiles!client_id(full_name, avatar_url),
            producer:profiles!producer_id(full_name, avatar_url)
          `)
          .eq('id', directChatId)
          .single();
          
        if (chatInfo) {
          const rawProducts = chatInfo.products as
            | { id?: string; name?: string; price_per_kg?: number; stock_kg?: number }
            | { id?: string; name?: string; price_per_kg?: number; stock_kg?: number }[]
            | null;
          const linkedProduct = Array.isArray(rawProducts) ? rawProducts[0] : rawProducts;
          setActiveProductId(chatInfo.product_id || linkedProduct?.id || undefined);
          setProductName(linkedProduct?.name || '');
          setProductPricePerKg(Number(linkedProduct?.price_per_kg) || 0);
          setProductStockKg(
            linkedProduct?.stock_kg !== undefined && linkedProduct?.stock_kg !== null
              ? Number(linkedProduct.stock_kg)
              : undefined
          );
          setProducerId(chatInfo.producer_id);
          setBuyerId(chatInfo.client_id);
          resolvedProducerId = chatInfo.producer_id;
          resolvedBuyerId = chatInfo.client_id;
          
          const isSeller = chatInfo.producer_id === session.user.id;
          const rawOther = (isSeller ? chatInfo.client : chatInfo.producer) as
            | { full_name?: string | null; avatar_url?: string | null }
            | { full_name?: string | null; avatar_url?: string | null }[]
            | null;
          const otherPerson = Array.isArray(rawOther) ? rawOther[0] : rawOther;

          setOtherPersonName(otherPerson?.full_name || 'Usuario');
          setOtherPersonAvatar(otherPerson?.avatar_url || '');
        }
      }

      if (!isActive) return;

      // Verificar compras pagadas y órdenes de venta pendientes entre las partes (+ Realtime en vivo)
      if (resolvedBuyerId && resolvedProducerId) {
        await refreshOrdersForPair(resolvedBuyerId, resolvedProducerId);

        if (isActive) {
          ordersChannel = supabase
            .channel(`chat_orders_${resolvedBuyerId}_${resolvedProducerId}`)
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'escrow_transactions' },
              () => {
                void refreshOrdersForPair(resolvedBuyerId, resolvedProducerId);
              }
            )
            .subscribe();
        }

        if (session.user.id === resolvedProducerId) {
          const { data: ownProds } = await supabase
            .from('products')
            .select('id, name, price_per_kg, stock_kg')
            .eq('producer_id', session.user.id)
            .order('created_at', { ascending: false });
          if (isActive && ownProds) {
            setMyProducerProducts(
              ownProds.map((p) => ({
                id: p.id,
                name: p.name,
                price_per_kg: Number(p.price_per_kg),
                stock_kg: Number(p.stock_kg),
              }))
            );
          }
        }
      } 

      setChatId(currentChatId);

      // === 3. CARGAR MENSAJES Y TIEMPO REAL ===
      if (currentChatId) {
        const { data: history } = await supabase
          .from('messages')
          .select('*')
          .eq('chat_id', currentChatId)
          .order('created_at', { ascending: true });
          
        if (history) setMessages(history);

        if (!isActive) return;

        activeChannel = supabase
          .channel(`chat_${currentChatId}`)
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${currentChatId}` },
            (payload) => {
              setMessages((prev) => {
                if (prev.find(m => m.id === payload.new.id)) return prev;
                return [...prev, payload.new as Message];
              });
            }
          )
          .subscribe();
      }
    };

    initChat();

    return () => {
      isActive = false; 
      if (activeChannel) {
        supabase.removeChannel(activeChannel);
      }
      if (ordersChannel) {
        supabase.removeChannel(ordersChannel);
      }
    };
  }, [productId, directChatId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setChatWarning(null);
    const validation = validateChatMessage(newMessage);
    if (!validation.ok) {
      setChatWarning(validation.error);
      return;
    }

    if (!chatId || !userId) {
      setChatWarning("La sala aún se está conectando, intenta de nuevo en un segundo.");
      return;
    }

    const textToSend = validation.data;
    setNewMessage(''); 

    const tempId = crypto.randomUUID();
    const tempMsg: Message = { id: tempId, sender_id: userId, content: textToSend, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, tempMsg]);

    const { data: realMsg, error } = await supabase.from('messages').insert({ chat_id: chatId, sender_id: userId, content: textToSend }).select().single();

    if (error) {
      setChatWarning(error.message || "No fue posible enviar el mensaje.");
      setMessages(prev => prev.filter(m => m.id !== tempId)); 
    } else if (realMsg) {
      setMessages(prev => prev.map(m => m.id === tempId ? realMsg : m)); 
    }
  };

  if (!productId && !directChatId) return null;

  const closeUrl = directChatId ? '/dashboard' : '/';
  
  // Generador local de avatar SVG con iniciales sin enviar datos personales a terceros
  const fallbackAvatar = getLocalInitialsAvatar(otherPersonName);
  const canInitiateAgreement = Boolean(
    userId && producerId && buyerId && userId === buyerId && buyerId !== producerId
  );
  const canIssueSalesOrder = Boolean(
    userId && producerId && buyerId && userId === producerId && buyerId !== producerId
  );

  return (
    <div className="fixed bottom-0 right-0 z-50 flex h-112.5 w-full flex-col overflow-hidden border border-slate-200 bg-white shadow-2xl sm:bottom-4 sm:right-4 sm:w-90 sm:rounded-t-xl">
      
      {/* HEADER REDISEÑADO CON LA FOTO Y FORMATO: Nombre (Producto) */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-3">
          <Link href={closeUrl} scroll={false} className="rounded-full p-1.5 text-slate-500 transition-colors hover:bg-slate-100">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </Link>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={otherPersonAvatar || fallbackAvatar} alt="Avatar" className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-tight text-slate-900 line-clamp-1">
                {otherPersonName} <span className="font-normal text-slate-500">({productName})</span>
              </span>
              <span className="text-[11px] text-green-600 font-medium">En línea</span>
            </div>
          </div>
        </div>
        {canInitiateAgreement && (
          <button
            type="button"
            onClick={() => {
              setSelectedOrderToPay(null);
              setIsEscrowOpen(true);
            }}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 shadow-2xs hover:bg-emerald-100 transition-colors"
            title="Comprar con Transbank Webpay Sandbox o registrar acuerdo comercial"
          >
            <span>💳</span>
            <span>Comprar</span>
          </button>
        )}
        {canIssueSalesOrder && (
          <button
            type="button"
            onClick={() => setIsSalesOrderOpen(true)}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 shadow-2xs hover:bg-blue-100 transition-colors"
            title="Generar una orden de venta para que el cliente pueda pagarla dentro de AgroMatch"
          >
            <span>🧾</span>
            <span>Orden Venta</span>
          </button>
        )}
      </header>

      <div className="border-b border-amber-100 bg-amber-50/90 px-3 py-1.5 text-[11px] leading-snug text-amber-900">
        🔒 <strong>Chat protegido:</strong> No compartas teléfonos, correos ni redes externas antes de pagar dentro de AgroMatch.
        {hasPaidOrder && (
          <Link href="/dashboard" className="ml-1 font-bold text-emerald-700 underline">
            Ver compra activa →
          </Link>
        )}
      </div>

      {canInitiateAgreement && pendingSalesOrder && (
        <div className="flex items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-950">
          <div className="min-w-0">
            <p className="font-bold truncate">
              🧾 Orden de venta: {pendingSalesOrder.quantity_units} kg de {pendingSalesOrder.crop_type}
            </p>
            <p className="text-[10px] text-emerald-800">
              Total ${pendingSalesOrder.total_amount.toLocaleString('es-CL')} CLP (${pendingSalesOrder.price_per_unit.toLocaleString('es-CL')}/kg)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedOrderToPay(pendingSalesOrder);
              setIsEscrowOpen(true);
            }}
            className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
          >
            Pagar ahora
          </button>
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto bg-white p-3">
        <div className="mb-4 text-center text-xs text-slate-400">Inicio de la conversación segura</div>
        
        {messages.map((msg) => {
          const isMe = msg.sender_id === userId;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[75%] px-3 py-2 text-[14px] leading-snug shadow-sm ${
                  isMe 
                  ? 'rounded-2xl rounded-br-sm bg-[#8b5cf6] text-white' 
                  : 'rounded-2xl rounded-bl-sm bg-[#f0f2f5] text-slate-900'
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {chatWarning && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 border-t border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700"
        >
          <span>⚠️ {chatWarning}</span>
          <button
            type="button"
            onClick={() => setChatWarning(null)}
            className="shrink-0 text-red-500 hover:text-red-800"
            aria-label="Cerrar aviso"
          >
            ✕
          </button>
        </div>
      )}

      <div className="border-t border-slate-200 bg-white p-2">
        <form onSubmit={sendMessage} className="flex items-center gap-2">
          <div className="flex flex-1 items-center overflow-hidden rounded-full bg-[#f0f2f5] px-3 py-1.5">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                if (chatWarning) setChatWarning(null);
              }}
              placeholder="Escribe tu consulta de cosecha..."
              className="w-full bg-transparent text-[14px] outline-none placeholder:text-slate-500"
            />
            <button
              type="submit"
              aria-label="Enviar mensaje"
              className="ml-2 rounded-full bg-emerald-600 p-1.5 text-white transition-colors hover:bg-emerald-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
            </button>
          </div>
        </form>
      </div>
      <EscrowAgreementModal
        key={selectedOrderToPay ? `order-${selectedOrderToPay.id}` : `prod-${activeProductId || productId || 'none'}`}
        isOpen={isEscrowOpen}
        onClose={() => {
          setIsEscrowOpen(false);
          setSelectedOrderToPay(null);
        }}
        existingOrderId={selectedOrderToPay?.id}
        existingOrderFixedQty={selectedOrderToPay?.quantity_units}
        initiatedByProducer={Boolean(selectedOrderToPay)}
        productId={selectedOrderToPay?.product_id || activeProductId || productId || undefined}
        cropName={selectedOrderToPay?.crop_type || productName || 'Cosecha'}
        defaultPricePerKg={selectedOrderToPay?.price_per_unit || productPricePerKg}
        availableStockKg={selectedOrderToPay ? undefined : productStockKg}
        producerId={producerId}
        buyerId={buyerId}
      />
      <SalesOrderModal
        key={`sales-chat-${chatId || buyerId}-${extractRequestedKgFromMessages(messages, buyerId) ?? 'any'}`}
        isOpen={isSalesOrderOpen}
        onClose={() => setIsSalesOrderOpen(false)}
        producerId={producerId}
        buyerId={buyerId}
        buyerName={otherPersonName}
        defaultCropName={productName}
        defaultQuantityKg={extractRequestedKgFromMessages(messages, buyerId) ?? 50}
        defaultPricePerKg={productPricePerKg}
        maxRequestedKg={extractRequestedKgFromMessages(messages, buyerId)}
        maxRequestedReason="cantidad solicitada en el chat"
        producerProducts={myProducerProducts}
        chatId={chatId}
      />
    </div>
  );
}
