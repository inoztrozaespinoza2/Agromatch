"use client";

import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { User } from '@supabase/supabase-js';
import Link from 'next/link';
import ChatWidget from '@/components/ChatWidget';
import Sidebar from '@/components/Sidebar';

interface Product {
  id: string;
  name: string;
  description: string; // <-- Agregamos la descripción a la interfaz
  price_per_kg: number;
  stock_kg: number;
  image_url?: string; 
}

interface Chat {
  id: string;
  producer_id: string;
  client_id: string;
  products: { name: string } | null;
  client: { full_name: string; avatar_url: string } | null;
  producer: { full_name: string; avatar_url: string } | null;
  messages: { content: string; created_at: string }[] | null; 
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [myChats, setMyChats] = useState<Chat[]>([]); 

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🔥 NUEVOS ESTADOS PARA MODO EDICIÓN 🔥
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);

  const loadDashboardData = async (userId: string, role: string) => {
    if (role === 'productor') {
      const { data: products } = await supabase
        .from('products')
        .select('id, name, description, price_per_kg, stock_kg, image_url') // Ahora pedimos también la descripción
        .eq('producer_id', userId)
        .order('created_at', { ascending: false });
      if (products) setMyProducts(products);
    }

    const { data: chats, error } = await supabase
      .from('chats')
      .select(`
        id, 
        producer_id, 
        client_id, 
        products(name),
        client:profiles!client_id(full_name, avatar_url),
        producer:profiles!producer_id(full_name, avatar_url),
        messages(content, created_at)
      `)
      .or(`producer_id.eq.${userId},client_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    
    if (error) console.error("Error cargando chats:", error);
    
    // @ts-expect-error - Supabase tipado
    if (chats) setMyChats(chats);
  };

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
      } else {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
        setUser(session.user);
        setUserRole(profile?.role || 'cliente');
        await loadDashboardData(session.user.id, profile?.role || 'cliente');
      }
      setLoading(false);
    };
    checkSession();
  }, [router]);

  // 🔥 FUNCIÓN PARA CARGAR LOS DATOS AL FORMULARIO 🔥
  const handleEditClick = (product: Product) => {
    setEditingProductId(product.id);
    setName(product.name);
    setDescription(product.description || '');
    setPrice(product.price_per_kg.toString());
    setStock(product.stock_kg.toString());
    setExistingImageUrl(product.image_url || null);
    
    // Llevamos al usuario hacia arriba para que vea el formulario
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 🔥 FUNCIÓN PARA LIMPIAR EL FORMULARIO Y CANCELAR 🔥
  const resetForm = () => {
    setEditingProductId(null);
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setExistingImageUrl(null);
    setImageFile(null);
    const fileInput = document.getElementById('image-upload') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Si estamos editando, conservamos la foto antigua a menos que suban una nueva
    let finalImageUrl = editingProductId ? existingImageUrl : null;

    if (imageFile && user) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${user.id}_${Math.random()}.${fileExt}`; 
      const filePath = `cosechas/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('product-images').upload(filePath, imageFile);

      if (uploadError) {
        alert("Error al subir la nueva imagen: " + uploadError.message);
        setIsSubmitting(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(filePath);
      finalImageUrl = publicUrl;
    }

    const productData = {
      producer_id: user?.id, 
      name, 
      description, 
      price_per_kg: parseFloat(price), 
      stock_kg: parseFloat(stock),
      image_url: finalImageUrl 
    };

    let dbError;

    // 🔥 DECIDIMOS SI ACTUALIZAR O CREAR 🔥
    if (editingProductId) {
      const { error } = await supabase.from('products').update(productData).eq('id', editingProductId);
      dbError = error;
    } else {
      const { error } = await supabase.from('products').insert([productData]);
      dbError = error;
    }

    setIsSubmitting(false);

    if (dbError) {
      alert(`Hubo un error al ${editingProductId ? 'actualizar' : 'publicar'}: ` + dbError.message);
    } else {
      resetForm();
      if (user && userRole) await loadDashboardData(user.id, userRole);
      router.refresh();
      alert(`Cosecha ${editingProductId ? 'actualizada' : 'publicada'} con éxito!`);
    }
  };

  const handleDelete = async (productId: string) => {
    if (!window.confirm('¿Eliminar esta cosecha definitivamente?')) return;
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (!error) {
      setMyProducts(myProducts.filter(p => p.id !== productId));
      if (editingProductId === productId) resetForm(); // Si borra lo que estaba editando, limpiamos
      router.refresh();
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><p className="font-bold text-slate-500">Cargando tu panel...</p></div>;
  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      <Sidebar />
      <main className="flex-1 p-4 sm:ml-64 sm:p-8 text-slate-800">
        <div className="mx-auto max-w-6xl">
          
          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-bold text-green-700">
              {userRole === 'productor' ? 'Panel de Productor' : 'Mi Cuenta (Comprador)'}
            </h1>
            <p className="text-sm text-slate-500">Gestiona tus mensajes y actividad</p>
          </div>

          <div className={`grid gap-8 ${userRole === 'productor' ? 'lg:grid-cols-2' : 'mx-auto max-w-3xl lg:grid-cols-1'}`}>
            {userRole === 'productor' && (
              <div className="space-y-8">
                
                {/* 🔥 EL FORMULARIO INTELIGENTE 🔥 */}
                <div className={`h-fit rounded-2xl border ${editingProductId ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white'} p-6 shadow-xl transition-colors`}>
                  <h2 className={`mb-6 text-xl font-bold ${editingProductId ? 'text-amber-800' : 'text-slate-800'}`}>
                    {editingProductId ? '✏️ Editando cosecha' : 'Publicar nueva cosecha'}
                  </h2>
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Nombre del producto</label>
                      <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500 bg-white" placeholder="Ej: Cerezas de Quillón" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Descripción</label>
                      <textarea required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500 bg-white" rows={3} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        {editingProductId ? 'Cambiar foto (Dejar vacío para mantener la actual)' : 'Foto de la cosecha (Opcional)'}
                      </label>
                      <input id="image-upload" type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files ? e.target.files[0] : null)} className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-500 file:mr-4 file:rounded-full file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700 hover:file:bg-green-100" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Precio / kg ($)</label>
                        <input type="number" required min="1" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500 bg-white" />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Stock (kg)</label>
                        <input type="number" required min="1" value={stock} onChange={(e) => setStock(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500 bg-white" />
                      </div>
                    </div>
                    
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={isSubmitting} className={`flex-1 rounded-lg py-3 font-bold text-white transition-colors disabled:opacity-50 ${editingProductId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-600 hover:bg-green-700'}`}>
                        {isSubmitting ? 'Procesando...' : (editingProductId ? 'Guardar Cambios' : 'Publicar Cosecha')}
                      </button>
                      
                      {editingProductId && (
                        <button type="button" onClick={resetForm} disabled={isSubmitting} className="rounded-lg bg-slate-200 px-6 py-3 font-bold text-slate-700 hover:bg-slate-300">
                          Cancelar
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                <div>
                  <h2 className="mb-6 text-xl font-bold text-slate-800">Mis cosechas activas</h2>
                  {myProducts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">Aún no tienes productos publicados.</div>
                  ) : (
                    <div className="space-y-4">
                      {myProducts.map((product) => (
                        <div key={product.id} className={`flex items-center justify-between rounded-2xl border p-3 shadow-sm transition-colors ${editingProductId === product.id ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white'}`}>
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={product.image_url || 'https://placehold.co/100x100/e2e8f0/64748b?text=Sin+Foto'} alt={product.name} className="h-full w-full object-cover" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-900 line-clamp-1">{product.name}</h3>
                              <p className="mt-0.5 text-xs text-slate-500">Stock: {product.stock_kg} kg | ${product.price_per_kg}</p>
                            </div>
                          </div>
                          
                          {/* 🔥 BOTONES DE ACCIÓN 🔥 */}
                          <div className="flex gap-2">
                            <button onClick={() => handleEditClick(product)} className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-600 hover:text-white" title="Editar">
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                            </button>
                            <button onClick={() => handleDelete(product.id)} className="rounded-lg bg-red-50 p-2 text-red-500 hover:bg-red-500 hover:text-white" title="Eliminar">
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div>
              <h2 className="mb-6 text-xl font-bold text-slate-800">Bandeja de Mensajes</h2>
              {myChats.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
                  <span className="text-4xl">📭</span>
                  <p className="mt-4">No tienes conversaciones activas.</p>
                  <p className="mt-2 text-sm">Ve al Marketplace para contactar a un productor.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myChats.map((chat) => {
                    const isSeller = chat.producer_id === user.id;
                    const isSelfChat = chat.producer_id === chat.client_id;
                    
                    const otherPersonName = isSelfChat ? 'Tú mismo (Auto-compra)' : (isSeller ? chat.client?.full_name : chat.producer?.full_name);
                    const otherPersonAvatar = isSelfChat ? null : (isSeller ? chat.client?.avatar_url : chat.producer?.avatar_url);
                    const lastMessage = chat.messages && chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].content : 'Sin mensajes aún...';
                    
                    return (
                      <Link key={chat.id} href={`/dashboard?chatId=${chat.id}`} scroll={false} className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-blue-300 hover:bg-slate-50">
                        <div className="flex w-full items-center gap-4 pr-4">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 shadow-sm">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={otherPersonAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${otherPersonName || 'A'}&backgroundColor=e2e8f0&textColor=475569`} alt="Avatar" className="h-full w-full object-cover" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <h3 className="font-bold text-slate-900 line-clamp-1">{otherPersonName || 'Usuario'}</h3>
                              <span className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${isSeller ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{isSeller ? 'Venta' : 'Compra'}</span>
                            </div>
                            <p className="text-xs font-semibold text-slate-500">Sobre: {chat.products?.name}</p>
                            <p className="mt-1 text-sm font-medium text-slate-600 line-clamp-1">{lastMessage}</p>
                          </div>
                        </div>
                        <div className="shrink-0 text-blue-400 opacity-50">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Suspense fallback={null}>
        <ChatWidget />
      </Suspense>
    </div>
  );
}