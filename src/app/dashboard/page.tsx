"use client";

import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { validateImageFile } from '@/lib/imageUpload';
import { validatePurchaseOrder, validateProductInput } from '@/lib/validations';
import { getLocalInitialsAvatar } from '@/lib/avatar';
import { User } from '@supabase/supabase-js';
import Link from 'next/link';
import ChatWidget from '@/components/ChatWidget';
import Sidebar from '@/components/Sidebar';
import SalesOrderModal from '@/components/SalesOrderModal';
import EscrowAgreementModal from '@/components/EscrowAgreementModal';

interface Product {
  id: string;
  producer_id: string; // <-- Ahora necesitamos saber quién lo vende
  name: string;
  description: string;
  price_per_kg: number;
  stock_kg: number;
  image_url?: string; 
  latitude?: number;  
  longitude?: number; 
  producer?: { full_name: string; avatar_url: string }; // <-- Datos del productor para el radar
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

interface PurchaseOrder {
  id: string;
  client_id: string;
  product_name: string;
  desired_kg: number;
  max_price_per_kg: number;
  created_at: string;
  client?: { full_name: string; avatar_url: string };
}

interface EscrowOrder {
  id: string;
  product_id?: string | null;
  purchase_order_id?: string | null;
  buyer_id: string | null;
  producer_id: string | null;
  initiated_by?: string | null;
  crop_type: string;
  quantity_units: number;
  price_per_unit: number;
  total_amount: number;
  status: string;
  payment_provider?: string | null;
  payment_environment?: string | null;
  payment_status?: string | null;
  buy_order?: string | null;
  authorization_code?: string | null;
  created_at: string;
}

const ORDER_STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  pending: { label: 'Pendiente de pago', badgeClass: 'bg-amber-100 text-amber-800' },
  funds_held: { label: 'Pagado (Webpay)', badgeClass: 'bg-emerald-100 text-emerald-800' },
  in_transit: { label: 'En tránsito', badgeClass: 'bg-blue-100 text-blue-800' },
  delivered: { label: 'Entregado', badgeClass: 'bg-indigo-100 text-indigo-800' },
  completed: { label: 'Completado', badgeClass: 'bg-green-100 text-green-900' },
  cancelled: { label: 'Cancelado', badgeClass: 'bg-slate-200 text-slate-600' },
  disputed: { label: 'En mediación', badgeClass: 'bg-red-100 text-red-800' },
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [myChats, setMyChats] = useState<Chat[]>([]);
  const [myOrders, setMyOrders] = useState<EscrowOrder[]>([]);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [salesOrderTarget, setSalesOrderTarget] = useState<PurchaseOrder | null>(null);
  const [orderToPay, setOrderToPay] = useState<EscrowOrder | null>(null); 
  
  // ESTADOS PARA ÓRDENES Y DEMANDAS
  const [myPurchaseOrders, setMyPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [marketPurchaseOrders, setMarketPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [marketProducts, setMarketProducts] = useState<Product[]>([]); // <-- NUEVO: Para las ofertas del cliente
  
  const [poName, setPoName] = useState('');
  const [poKg, setPoKg] = useState('');
  const [poPrice, setPoPrice] = useState('');
  const [isSubmittingPo, setIsSubmittingPo] = useState(false);

  // ESTADOS DEL PRODUCTOR
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);

  // ESTADOS PARA EL GPS
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const loadDashboardData = async (userId: string, role: string) => {
    // 1. Cargar datos si es productor
    if (role === 'productor') {
      const { data: products } = await supabase
        .from('products')
        .select('id, producer_id, name, description, price_per_kg, stock_kg, image_url, latitude, longitude')
        .eq('producer_id', userId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (products) setMyProducts(products);

      const { data: pos } = await supabase
        .from('purchase_orders')
        .select('*, client:profiles!client_id(full_name, avatar_url)')
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (pos) setMarketPurchaseOrders(pos as unknown as PurchaseOrder[]);
    }

    // 2. Cargar datos si es cliente
    if (role === 'cliente') {
      const { data: pos } = await supabase
        .from('purchase_orders')
        .select('*')
        .eq('client_id', userId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (pos) setMyPurchaseOrders(pos);

      // Cargar los productos del mercado para ver coincidencias
      const { data: marketProds } = await supabase
        .from('products')
        .select('*, producer:profiles!producer_id(full_name, avatar_url)')
        .order('created_at', { ascending: false })
        .limit(100);
      if (marketProds) setMarketProducts(marketProds as unknown as Product[]);
    }

    // 3. Cargar Chats (para ambos)
    const { data: chats } = await supabase
      .from('chats')
      .select(`
        id, producer_id, client_id, products(name),
        client:profiles!client_id(full_name, avatar_url),
        producer:profiles!producer_id(full_name, avatar_url),
        messages(content, created_at)
      `)
      .or(`producer_id.eq.${userId},client_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (chats) setMyChats(chats as unknown as Chat[]);

    // 4. Cargar Órdenes / Compras y Ventas (Transbank Sandbox / Órdenes de Venta)
    const { data: orders } = await supabase
      .from('escrow_transactions')
      .select(
        'id, product_id, purchase_order_id, buyer_id, producer_id, initiated_by, crop_type, quantity_units, price_per_unit, total_amount, status, payment_provider, payment_environment, payment_status, buy_order, authorization_code, created_at'
      )
      .or(`buyer_id.eq.${userId},producer_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(20);

    if (orders) setMyOrders(orders as EscrowOrder[]);
  };

  // Suscripción en tiempo real para recibir nuevas Órdenes de Venta y cambios de estado al instante
  useEffect(() => {
    if (!user?.id || !userRole) return;
    const channel = supabase
      .channel(`orders_${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'escrow_transactions' },
        () => {
          loadDashboardData(user.id, userRole);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, userRole]);

  const handleTransitionOrder = async (orderId: string, nextStatus: string) => {
    setUpdatingOrderId(orderId);
    const { error } = await supabase.rpc('transition_escrow_status', {
      p_escrow_id: orderId,
      p_next_status: nextStatus,
    });
    setUpdatingOrderId(null);

    if (error) {
      alert('No se pudo actualizar el estado: ' + error.message);
      return;
    }

    if (user && userRole) {
      await loadDashboardData(user.id, userRole);
    }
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

  // FUNCIONES DE ÓRDENES DE COMPRA (CLIENTES)
  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingPo(true);
    const validation = validatePurchaseOrder({
      productName: poName,
      desiredKg: poKg,
      maxPricePerKg: poPrice,
    });
    if (!validation.ok) {
      alert(validation.error);
      setIsSubmittingPo(false);
      return;
    }
    const { error } = await supabase.from('purchase_orders').insert([{
      client_id: user?.id,
      product_name: validation.data.product_name,
      desired_kg: validation.data.desired_kg,
      max_price_per_kg: validation.data.max_price_per_kg
    }]);
    
    setIsSubmittingPo(false);
    if (error) {
      alert('Hubo un error: ' + error.message);
    } else {
      setPoName(''); setPoKg(''); setPoPrice('');
      if (user && userRole) await loadDashboardData(user.id, userRole);
      alert('¡Orden de compra publicada en el mercado!');
    }
  };

  const handleDeletePO = async (id: string) => {
    if (!window.confirm('¿Cancelar esta orden de compra?')) return;
    const { error } = await supabase.from('purchase_orders').delete().eq('id', id);
    if (!error) {
      setMyPurchaseOrders(myPurchaseOrders.filter(p => p.id !== id));
    }
  };

  // 🔥 FUNCIÓN DE MATCH PARA EL PRODUCTOR 🔥
  const handleMatch = async (po: PurchaseOrder) => {
    if (!user) return;
    const { data: existingChat } = await supabase.from('chats').select('id').eq('producer_id', user.id).eq('client_id', po.client_id).limit(1).maybeSingle();
    if (existingChat) {
      router.push(`/dashboard?chatId=${existingChat.id}`);
      return;
    }
    const matchingProduct = myProducts.find(p => p.name.toLowerCase().includes(po.product_name.toLowerCase())) || myProducts[0];
    const chatPayload: { producer_id: string; client_id: string; product_id?: string } = {
      producer_id: user.id,
      client_id: po.client_id,
    };
    if (matchingProduct) chatPayload.product_id = matchingProduct.id;

    const { data: newChat, error } = await supabase.from('chats').insert([chatPayload]).select().single();
    if (newChat) {
      router.push(`/dashboard?chatId=${newChat.id}`);
      router.refresh();
    } else {
      alert('Error al iniciar el Match: ' + error?.message);
    }
  };

  // 🔥 NUEVA FUNCIÓN: CONTACTAR DESDE EL RADAR DE OFERTAS (CLIENTE) 🔥
  const handleContactProducer = async (product: Product) => {
    if (!user) return;
    
    // Verificamos si ya hay un chat abierto
    const { data: existingChat } = await supabase.from('chats').select('id').eq('client_id', user.id).eq('producer_id', product.producer_id).limit(1).maybeSingle();
    if (existingChat) {
      router.push(`/dashboard?chatId=${existingChat.id}`);
      return;
    }

    const { data: newChat, error } = await supabase.from('chats').insert([{
      client_id: user.id,
      producer_id: product.producer_id,
      product_id: product.id
    }]).select().single();
    
    if (newChat) {
      router.push(`/dashboard?chatId=${newChat.id}`);
      router.refresh();
    } else {
      alert('Error al iniciar chat: ' + error?.message);
    }
  };

  // FUNCIÓN GPS
  const handleGetLocation = () => {
    setIsLocating(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude);
          setLongitude(position.coords.longitude);
          setIsLocating(false);
        },
        (error) => {
          console.error(error);
          alert("Error obteniendo ubicación.");
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    } else {
      alert("Tu navegador no soporta geolocalización.");
      setIsLocating(false);
    }
  };

  const handleEditClick = (product: Product) => {
    setEditingProductId(product.id);
    setName(product.name);
    setDescription(product.description || '');
    setPrice(product.price_per_kg.toString());
    setStock(product.stock_kg.toString());
    setExistingImageUrl(product.image_url || null);
    setLatitude(product.latitude || null);
    setLongitude(product.longitude || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingProductId(null);
    setName(''); setDescription(''); setPrice(''); setStock('');
    setExistingImageUrl(null); setImageFile(null);
    setLatitude(null); setLongitude(null);
    const fileInput = document.getElementById('image-upload') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const productCheck = validateProductInput({
      name,
      description,
      pricePerKg: price,
      stockKg: stock,
    });
    if (!productCheck.ok) {
      alert(productCheck.error);
      setIsSubmitting(false);
      return;
    }

    let finalImageUrl = editingProductId ? existingImageUrl : null;

    if (imageFile && user) {
      const imageCheck = validateImageFile(imageFile);
      if (!imageCheck.ok) {
        alert(imageCheck.error);
        setIsSubmitting(false); return;
      }
      const fileExt = imageCheck.ext;
      const fileName = `${user.id}_${crypto.randomUUID()}.${fileExt}`; 
      const { error: uploadError } = await supabase.storage.from('product-images').upload(`cosechas/${fileName}`, imageFile);
      if (uploadError) {
        alert("Error al subir la imagen.");
        setIsSubmitting(false); return;
      }
      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(`cosechas/${fileName}`);
      finalImageUrl = publicUrl;
    }

    const productData = {
      producer_id: user?.id, 
      name: productCheck.data.name,
      description: productCheck.data.description,
      price_per_kg: productCheck.data.price_per_kg,
      stock_kg: productCheck.data.stock_kg,
      image_url: finalImageUrl,
      latitude, longitude  
    };

    let dbError;
    if (editingProductId) {
      const { error } = await supabase.from('products').update(productData).eq('id', editingProductId);
      dbError = error;
    } else {
      const { error } = await supabase.from('products').insert([productData]);
      dbError = error;
    }

    setIsSubmitting(false);
    if (dbError) {
      alert(`Hubo un error: ` + dbError.message);
    } else {
      resetForm();
      if (user && userRole) await loadDashboardData(user.id, userRole);
      router.refresh();
      alert(`Cosecha guardada con éxito!`);
    }
  };

  const handleDelete = async (productId: string) => {
    if (!window.confirm('¿Eliminar esta cosecha definitivamente?')) return;
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (!error) {
      setMyProducts(myProducts.filter(p => p.id !== productId));
      if (editingProductId === productId) resetForm(); 
      router.refresh();
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><p className="font-bold text-slate-500">Cargando tu panel...</p></div>;
  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      <Sidebar />
      <main className="flex-1 p-4 sm:ml-64 sm:p-8 text-slate-800">
        <div className="mx-auto max-w-7xl">
          
          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-bold text-green-700">
              {userRole === 'productor' ? 'Panel de Productor' : 'Mi Cuenta (Comprador)'}
            </h1>
            <p className="text-sm text-slate-500">Gestiona tus operaciones y mensajes</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            
            {/* COLUMNA IZQUIERDA: GESTIÓN DE PRODUCTOS / DEMANDAS */}
            <div className="space-y-8">
              
              {userRole === 'productor' ? (
                <>
                  <div className={`h-fit rounded-2xl border ${editingProductId ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white'} p-6 shadow-xl transition-colors`}>
                    <h2 className={`mb-6 text-xl font-bold ${editingProductId ? 'text-amber-800' : 'text-slate-800'}`}>
                      {editingProductId ? '✏️ Editando cosecha' : 'Publicar nueva cosecha'}
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-5">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Nombre del producto</label>
                        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500 bg-white" placeholder="Ej: Cerezas" />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Descripción</label>
                        <textarea required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500 bg-white" rows={2} />
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <label className="mb-2 block text-sm font-medium text-slate-700">Ubicación GPS</label>
                        <div className="flex items-center gap-3">
                          <button type="button" onClick={handleGetLocation} disabled={isLocating} className="flex items-center gap-2 rounded-lg bg-blue-100 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-200 transition-colors">
                            <span className="text-lg">📍</span> {isLocating ? 'Buscando...' : 'Fijar ubicación'}
                          </button>
                          {latitude && longitude && <span className="text-xs font-bold text-green-600">¡Lista! ✅</span>}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Foto</label>
                        <input id="image-upload" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files ? e.target.files[0] : null)} className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm" />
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
                    <h2 className="mb-4 text-xl font-bold text-slate-800">Mis Cosechas</h2>
                    <div className="space-y-4">
                      {myProducts.map((product) => (
                        <div key={product.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={product.image_url || '/images/no-image.svg'} alt={product.name} className="h-full w-full object-cover" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-900">{product.name}</h3>
                              <p className="text-xs text-slate-500">Stock: {product.stock_kg} kg | ${product.price_per_kg}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => handleEditClick(product)} className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-600 hover:text-white">✏️</button>
                            <button onClick={() => handleDelete(product.id)} className="rounded-lg bg-red-50 p-2 text-red-500 hover:bg-red-500 hover:text-white">🗑️</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* VISTA CLIENTE: Crear Orden de Compra */}
                  <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                    <h2 className="mb-2 text-xl font-bold text-slate-800">📋 Solicitar Cosecha</h2>
                    <p className="mb-6 text-sm text-slate-500">¿No encuentras lo que buscas en el mapa? Publica tu demanda y los productores te contactarán o mira el radar de ofertas.</p>
                    <form onSubmit={handleCreatePO} className="space-y-5">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">¿Qué producto buscas?</label>
                        <input type="text" required value={poName} onChange={(e) => setPoName(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500" placeholder="Ej: Tomates Larga Vida" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="mb-1 block text-sm font-medium text-slate-700">Kilos deseados</label>
                          <input type="number" required min="1" value={poKg} onChange={(e) => setPoKg(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500" />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-slate-700">Pago máximo / kg ($)</label>
                          <input type="number" required min="1" value={poPrice} onChange={(e) => setPoPrice(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500" />
                        </div>
                      </div>
                      <button type="submit" disabled={isSubmittingPo} className="w-full rounded-lg bg-green-600 py-3 font-bold text-white hover:bg-green-700 disabled:opacity-50">
                        {isSubmittingPo ? 'Publicando...' : 'Publicar Demanda'}
                      </button>
                    </form>
                  </div>

                  <div>
                    <h2 className="mb-4 text-xl font-bold text-slate-800">Mis Demandas Activas</h2>
                    {myPurchaseOrders.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">No tienes demandas publicadas.</div>
                    ) : (
                      <div className="space-y-3">
                        {myPurchaseOrders.map((po) => (
                          <div key={po.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                            <div>
                              <h4 className="font-bold text-slate-900">{po.product_name}</h4>
                              <p className="text-sm text-slate-600">{po.desired_kg} kg | Pago máx: ${po.max_price_per_kg}</p>
                            </div>
                            <button onClick={() => handleDeletePO(po.id)} className="text-red-500 hover:text-red-700 font-bold text-sm">Cancelar</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* COLUMNA DERECHA: RADARES DE MATCH Y MENSAJES */}
            <div className="space-y-8">
              
              {/* RADAR DE DEMANDA (Solo Productores - Verde) */}
              {userRole === 'productor' && (
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-800">📡 Radar de Demanda</h2>
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                    </span>
                  </div>
                  
                  {marketPurchaseOrders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">No hay clientes buscando productos por ahora.</div>
                  ) : (
                    <div className="space-y-3">
                      {marketPurchaseOrders.map(po => {
                        const isMatch = myProducts.some(p => p.name.toLowerCase().includes(po.product_name.toLowerCase()) && p.price_per_kg <= po.max_price_per_kg);

                        return (
                          <div key={po.id} className={`rounded-xl border p-4 shadow-sm transition-colors ${isMatch ? 'border-green-400 bg-green-50' : 'border-slate-200 bg-white'}`}>
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <h4 className="font-bold text-slate-900">{po.product_name}</h4>
                                <p className="text-sm font-medium text-slate-600">Busca: {po.desired_kg} kg | Paga hasta: ${po.max_price_per_kg}/kg</p>
                                <div className="mt-2 flex items-center gap-2">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={po.client?.avatar_url || getLocalInitialsAvatar(po.client?.full_name)} alt="avatar" className="h-5 w-5 rounded-full" />
                                  <span className="text-xs font-bold text-slate-500">{po.client?.full_name}</span>
                                </div>
                              </div>
                              <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                                <button
                                  type="button"
                                  onClick={() => setSalesOrderTarget(po)}
                                  className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition-transform hover:scale-105 hover:bg-blue-700"
                                  title="Generar una Orden de Venta formal para que este cliente la pague dentro de AgroMatch"
                                >
                                  🧾 Orden de Venta
                                </button>
                                <button 
                                  onClick={() => handleMatch(po)} 
                                  className={`rounded-lg px-3.5 py-2 text-xs font-bold shadow-sm transition-transform hover:scale-105 ${isMatch ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-slate-800 text-white hover:bg-slate-900'}`}
                                >
                                  {isMatch ? '¡Hacer Match! 🤝' : 'Chat'}
                                </button>
                              </div>
                            </div>
                            {isMatch && <p className="mt-3 text-xs font-bold text-green-700">🌟 ¡Tienes un producto ideal para este cliente!</p>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 🔥 NUEVO: RADAR DE OFERTAS RECOMENDADAS (Solo Clientes - Azul) 🔥 */}
              {userRole === 'cliente' && (
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-800">🎯 Ofertas Recomendadas</h2>
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                    </span>
                  </div>
                  
                  {(() => {
                    const recommendedOffers = marketProducts.filter(product => 
                      myPurchaseOrders.some(po => 
                        product.name.toLowerCase().includes(po.product_name.toLowerCase()) &&
                        product.price_per_kg <= po.max_price_per_kg
                      )
                    );

                    if (myPurchaseOrders.length === 0) {
                      return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">Publica una demanda primero para que el radar te busque ofertas.</div>;
                    }

                    if (recommendedOffers.length === 0) {
                      return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">Aún no hay cosechas que coincidan exactamente con tu precio y búsqueda.</div>;
                    }

                    return (
                      <div className="space-y-3">
                        {recommendedOffers.map(product => (
                          <div key={product.id} className="rounded-xl border border-blue-400 bg-blue-50 p-4 shadow-sm transition-colors">
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <h4 className="font-bold text-slate-900">{product.name}</h4>
                                <p className="text-sm font-medium text-slate-600">Stock: {product.stock_kg} kg | Precio: ${product.price_per_kg}/kg</p>
                                <div className="mt-2 flex items-center gap-2">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={product.producer?.avatar_url || getLocalInitialsAvatar(product.producer?.full_name)} alt="avatar" className="h-5 w-5 rounded-full" />
                                  <span className="text-xs font-bold text-slate-500">{product.producer?.full_name}</span>
                                </div>
                              </div>
                              <button 
                                onClick={() => handleContactProducer(product)} 
                                className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-transform hover:scale-105 hover:bg-blue-700"
                              >
                                Contactar 🛒
                              </button>
                            </div>
                            <p className="mt-3 text-xs font-bold text-blue-700">🎯 ¡Hace match con una de tus búsquedas activas!</p>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* MIS COMPRAS Y VENTAS (TRANSBANK SANDBOX / ACUERDOS) */}
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-800">💳 Mis Compras y Ventas</h2>
                  <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-bold text-slate-600">
                    {myOrders.length} registradas
                  </span>
                </div>

                {myOrders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                    Aún no tienes compras ni acuerdos registrados. Inicia un chat en el catálogo y presiona <strong>Comprar</strong> para probar Transbank Webpay Sandbox.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myOrders.map((order) => {
                      const isSeller = order.producer_id === user?.id;
                      const meta = ORDER_STATUS_META[order.status] || {
                        label: order.status,
                        badgeClass: 'bg-slate-100 text-slate-700',
                      };
                      const isBusy = updatingOrderId === order.id;

                      const isFromProducer = order.initiated_by === 'producer';
                      const isIncomingSalesOrder = !isSeller && isFromProducer && order.status === 'pending';

                      return (
                        <div
                          key={order.id}
                          className={`rounded-2xl border p-4 shadow-sm ${
                            isIncomingSalesOrder
                              ? 'border-emerald-400 bg-emerald-50/50'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold text-slate-900">{order.crop_type}</h3>
                                <span
                                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    isSeller
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-blue-100 text-blue-800'
                                  }`}
                                >
                                  {isSeller ? 'Venta' : 'Compra'}
                                </span>
                                {isFromProducer && (
                                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                                    🧾 {isSeller ? 'Orden enviada' : 'Orden de venta recibida'}
                                  </span>
                                )}
                                {order.payment_environment === 'integration' && order.buy_order && (
                                  <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-800">
                                    Sandbox
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-600">
                                {order.quantity_units} kg × ${Number(order.price_per_unit).toLocaleString('es-CL')} ={' '}
                                <strong className="text-slate-900">
                                  ${Number(order.total_amount).toLocaleString('es-CL')} CLP
                                </strong>
                              </p>
                              {order.buy_order && (
                                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                                  OC: {order.buy_order}
                                  {order.authorization_code ? ` · Auth: ${order.authorization_code}` : ''}
                                </p>
                              )}
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                            {!isSeller && order.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setOrderToPay(order)}
                                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  💳 Pagar con Webpay (Sandbox)
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleTransitionOrder(order.id, 'cancelled')}
                                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                >
                                  {isFromProducer ? 'Rechazar orden' : 'Cancelar orden'}
                                </button>
                              </>
                            )}
                            {isSeller && isFromProducer && order.status === 'pending' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleTransitionOrder(order.id, 'cancelled')}
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                              >
                                Anular orden enviada
                              </button>
                            )}
                            {isSeller && order.status === 'funds_held' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleTransitionOrder(order.id, 'in_transit')}
                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                              >
                                Marcar en tránsito
                              </button>
                            )}
                            {isSeller && (order.status === 'funds_held' || order.status === 'in_transit') && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleTransitionOrder(order.id, 'delivered')}
                                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                Marcar entregado
                              </button>
                            )}
                            {!isSeller && order.status === 'delivered' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleTransitionOrder(order.id, 'completed')}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                Confirmar recepción conforme
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* BANDEJA DE MENSAJES (Ambos) */}
              <div>
                <h2 className="mb-4 text-xl font-bold text-slate-800">Bandeja de Mensajes</h2>
                {myChats.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
                    <span className="text-4xl">📭</span>
                    <p className="mt-4">No tienes conversaciones activas.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myChats.map((chat) => {
                      const isSeller = chat.producer_id === user?.id;
                      const isSelfChat = chat.producer_id === chat.client_id;
                      const otherPersonName = isSelfChat ? 'Tú mismo' : (isSeller ? chat.client?.full_name : chat.producer?.full_name);
                      const otherPersonAvatar = isSelfChat ? null : (isSeller ? chat.client?.avatar_url : chat.producer?.avatar_url);
                      const lastMessage = chat.messages && chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].content : 'Sin mensajes aún...';
                      
                      return (
                        <Link key={chat.id} href={`/dashboard?chatId=${chat.id}`} scroll={false} className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-blue-300 hover:bg-slate-50">
                          <div className="flex w-full items-center gap-4 pr-4">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-slate-100 shadow-sm">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={otherPersonAvatar || getLocalInitialsAvatar(otherPersonName)} alt="Avatar" className="h-full w-full object-cover" />
                            </div>
                            <div className="flex-1 overflow-hidden">
                              <div className="flex items-center gap-3">
                                <h3 className="font-bold text-slate-900 truncate">{otherPersonName || 'Usuario'}</h3>
                                <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${isSeller ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{isSeller ? 'Venta' : 'Compra'}</span>
                              </div>
                              <p className="text-xs font-semibold text-slate-500 truncate">Asunto: {chat.products?.name || 'Orden de Compra'}</p>
                              <p className="mt-1 text-sm font-medium text-slate-600 truncate">{lastMessage}</p>
                            </div>
                          </div>
                          <div className="shrink-0 text-blue-400 opacity-50">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m9 18 6-6-6-6"/></svg>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </main>

      <Suspense fallback={null}>
        <ChatWidget />
      </Suspense>

      {salesOrderTarget && user && (
        <SalesOrderModal
          key={`po-${salesOrderTarget.id}`}
          isOpen={true}
          onClose={() => setSalesOrderTarget(null)}
          producerId={user.id}
          buyerId={salesOrderTarget.client_id}
          buyerName={salesOrderTarget.client?.full_name || 'Comprador'}
          purchaseOrderId={salesOrderTarget.id}
          defaultCropName={salesOrderTarget.product_name}
          defaultQuantityKg={salesOrderTarget.desired_kg}
          defaultPricePerKg={salesOrderTarget.max_price_per_kg}
          maxRequestedKg={salesOrderTarget.desired_kg}
          maxRequestedReason="petición de compra publicada"
          producerProducts={myProducts.map((p) => ({
            id: p.id,
            name: p.name,
            price_per_kg: Number(p.price_per_kg),
            stock_kg: Number(p.stock_kg),
          }))}
          onSuccess={() => {
            if (user && userRole) loadDashboardData(user.id, userRole);
          }}
        />
      )}

      {orderToPay && user && orderToPay.producer_id && (
        <EscrowAgreementModal
          key={`pay-order-${orderToPay.id}`}
          isOpen={true}
          onClose={() => setOrderToPay(null)}
          existingOrderId={orderToPay.id}
          existingOrderFixedQty={Number(orderToPay.quantity_units)}
          initiatedByProducer={orderToPay.initiated_by === 'producer'}
          productId={orderToPay.product_id || undefined}
          cropName={orderToPay.crop_type}
          defaultPricePerKg={Number(orderToPay.price_per_unit)}
          producerId={orderToPay.producer_id}
          buyerId={user.id}
          onSuccess={() => {
            if (user && userRole) loadDashboardData(user.id, userRole);
          }}
        />
      )}
    </div>
  );
}
