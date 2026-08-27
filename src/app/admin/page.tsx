"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/infrastructure/database/supabaseClient';
import Sidebar from '@/components/Sidebar';

interface AdminProfile {
  id: string;
  full_name: string;
  avatar_url: string;
  role: string;
}

interface AdminProduct {
  id: string;
  name: string;
  profiles: { full_name: string } | null;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);

  // 🔥 SOLUCIÓN: Metemos la función DENTRO del useEffect para que el linter sea feliz
  useEffect(() => {
    const loadData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/');
        return;
      }
      
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      if (profile?.role !== 'admin') {
        router.push('/');
        return;
      }

      const { data: allUsers } = await supabase.from('profiles').select('*').neq('id', session.user.id).order('created_at', { ascending: false });
      if (allUsers) setUsers(allUsers as AdminProfile[]);

      const { data: allProducts } = await supabase.from('products').select('id, name, profiles(full_name)').order('created_at', { ascending: false });
      // @ts-expect-error - Supabase devuelve tipos anidados complejos
      if (allProducts) setProducts(allProducts);

      setLoading(false);
    };

    loadData();
  }, [router]);

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!window.confirm(`⚠️ PELIGRO: ¿Estás seguro de que quieres eliminar a ${userName} y TODOS sus datos?`)) return;

    const { error } = await supabase.rpc('delete_user_as_admin', { target_user_id: userId });
    
    if (error) {
      alert("Error al eliminar usuario: " + error.message);
    } else {
      alert(`Usuario ${userName} eliminado del sistema.`);
      // ACTUALIZACIÓN OPTIMISTA: Lo borramos de la pantalla sin recargar la base de datos
      setUsers(prevUsers => prevUsers.filter(u => u.id !== userId));
    }
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    if (!window.confirm(`¿Eliminar definitivamente el producto: ${productName}?`)) return;

    const { error } = await supabase.from('products').delete().eq('id', productId);
    
    if (error) {
      alert("Error al eliminar producto: " + error.message);
    } else {
      // ACTUALIZACIÓN OPTIMISTA: Borramos el producto de la pantalla
      setProducts(prevProducts => prevProducts.filter(p => p.id !== productId));
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><p className="font-bold text-slate-500">Cargando Modo Dios...</p></div>;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      <Sidebar />
      <main className="flex-1 p-4 sm:ml-64 sm:p-8 text-slate-800">
        <div className="mx-auto max-w-6xl">
          
          <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
            <h1 className="text-2xl font-black text-red-700">👑 Panel de Administración</h1>
            <p className="text-sm font-medium text-red-600">Tienes control total sobre la plataforma. Cuidado con lo que borras.</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* LISTA DE USUARIOS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-bold text-slate-900">Usuarios Registrados ({users.length})</h2>
              <div className="space-y-3">
                {users.map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 overflow-hidden rounded-full border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${u.full_name || 'U'}`} alt="avatar" className="h-full w-full object-cover" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{u.full_name || 'Sin nombre'}</p>
                        <p className="text-xs uppercase text-slate-500">{u.role}</p>
                      </div>
                    </div>
                    <button onClick={() => handleDeleteUser(u.id, u.full_name)} className="rounded bg-red-100 px-3 py-1 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white">
                      Eliminar
                    </button>
                  </div>
                ))}
                {users.length === 0 && <p className="text-sm text-slate-500">No hay otros usuarios.</p>}
              </div>
            </div>

            {/* LISTA DE COSECHAS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-bold text-slate-900">Todas las Cosechas ({products.length})</h2>
              <div className="space-y-3">
                {products.map(p => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div>
                      <p className="font-bold text-slate-900 line-clamp-1">{p.name}</p>
                      <p className="text-xs text-slate-500">De: {p.profiles?.full_name}</p>
                    </div>
                    <button onClick={() => handleDeleteProduct(p.id, p.name)} className="rounded bg-red-100 px-3 py-1 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white">
                      Borrar
                    </button>
                  </div>
                ))}
                {products.length === 0 && <p className="text-sm text-slate-500">No hay cosechas publicadas.</p>}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}