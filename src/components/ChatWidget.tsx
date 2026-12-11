"use client";

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { validateChatMessage } from '@/lib/validations';
import { getLocalInitialsAvatar } from '@/lib/avatar';
import EscrowAgreementModal from '@/components/EscrowAgreementModal';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { RealtimeChannel } from '@supabase/supabase-js';

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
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
  const [productName, setProductName] = useState('');
  const [producerId, setProducerId] = useState('');
  const [buyerId, setBuyerId] = useState('');
  const [isEscrowOpen, setIsEscrowOpen] = useState(false);
  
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

    const initChat = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !isActive) return;
      setUserId(session.user.id);

      let currentChatId = directChatId;

      // === 1. LÓGICA DEL COMPRADOR (Marketplace) ===
      if (productId && !directChatId) {
        const { data: product } = await supabase.from('products').select('name, producer_id').eq('id', productId).single();
        
        if (product) {
          setProductName(product.name);
          setProducerId(product.producer_id);
          setBuyerId(session.user.id);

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
            producer_id,
            client_id,
            products(name),
            client:profiles!client_id(full_name, avatar_url),
            producer:profiles!producer_id(full_name, avatar_url)
          `)
          .eq('id', directChatId)
          .single();
          
        if (chatInfo) {
          // @ts-expect-error - Supabase tipado
          setProductName(chatInfo.products?.name || '');
          setProducerId(chatInfo.producer_id);
          setBuyerId(chatInfo.client_id);
          
          const isSeller = chatInfo.producer_id === session.user.id;
          const otherPerson = isSeller ? chatInfo.client : chatInfo.producer;
          
          // @ts-expect-error - cualquier cosa
          setOtherPersonName(otherPerson?.full_name || 'Usuario');
          // @ts-expect-error - cualquier cosa
          setOtherPersonAvatar(otherPerson?.avatar_url || '');
        }
      }

      if (!isActive) return; 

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
    };
  }, [productId, directChatId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateChatMessage(newMessage);
    if (!validation.ok) { alert(validation.error); return; }

    if (!chatId || !userId) {
      alert("La sala aún se está conectando, intenta de nuevo en un segundo.");
      return;
    }

    const textToSend = validation.data;
    setNewMessage(''); 

    const tempId = crypto.randomUUID();
    const tempMsg: Message = { id: tempId, sender_id: userId, content: textToSend, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, tempMsg]);

    const { data: realMsg, error } = await supabase.from('messages').insert({ chat_id: chatId, sender_id: userId, content: textToSend }).select().single();

    if (error) {
      alert("Error al enviar mensaje: " + error.message);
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
            onClick={() => setIsEscrowOpen(true)}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 shadow-2xs hover:bg-emerald-100 transition-colors"
            title="Registrar acuerdo comercial en estado pendiente (Ley 21.719)"
          >
            <span>🛡️</span>
            <span>Acuerdo</span>
          </button>
        )}
      </header>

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

      <div className="border-t border-slate-200 bg-white p-2">
        <form onSubmit={sendMessage} className="flex items-center gap-2">
          <div className="hidden gap-2 px-1 text-blue-500 sm:flex">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
          </div>
          <div className="flex flex-1 items-center overflow-hidden rounded-full bg-[#f0f2f5] px-3 py-1.5">
            <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Aa" className="w-full bg-transparent text-[14px] outline-none placeholder:text-slate-500" />
            <button type="submit" className="ml-2 font-bold text-blue-500 transition-colors hover:text-blue-600">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/></svg>
            </button>
          </div>
        </form>
      </div>
      <EscrowAgreementModal
        isOpen={isEscrowOpen}
        onClose={() => setIsEscrowOpen(false)}
        productId={productId || undefined}
        cropName={productName || 'Cosecha'}
        producerId={producerId}
        buyerId={buyerId}
      />
    </div>
  );
}
