"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { useRouter, usePathname } from 'next/navigation';

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsLoggedIn(!!session);
      
      if (session) {
        const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
        setProfile(data);
      }
      setLoading(false);
    };
    
    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
      if (!session) setProfile(null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    // 🔥 SISTEMA DE SEGURIDAD: Revocar privilegios de administrador antes de salir 🔥
    if (profile?.role === 'admin') {
      await supabase
        .from('profiles')
        .update({ role: 'cliente' }) // Lo degradamos a cliente normal
        .eq('id', profile.id);
    }

    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setProfile(null);
    router.push('/');
    router.refresh();
  };

  const navItemClass = (path: string) => `flex items-center gap-3 rounded-lg px-4 py-3 font-medium transition-colors ${
    pathname === path ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

  return (
    <aside className="z-40 flex w-full flex-col border-b border-slate-200 bg-white sm:fixed sm:inset-y-0 sm:left-0 sm:h-screen sm:w-64 sm:border-b-0 sm:border-r">
      
      <div className="flex items-center justify-center border-b border-slate-100 p-6">
        <Link href="/" className="text-2xl font-extrabold tracking-tight text-green-700 transition-transform hover:scale-105">
          AgroMatch 🚀
        </Link>
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto p-4">
        <Link href="/" className={navItemClass('/')}>
          🏠 Inicio Marketplace
        </Link>
        
        {isLoggedIn && profile?.role !== 'admin' && (
          <Link href="/dashboard" className={navItemClass('/dashboard')}>
            📭 Mi Panel (Mensajes)
          </Link>
        )}

        {isLoggedIn && (
          <Link href="/profile" className={navItemClass('/profile')}>
            ⚙️ Editar Perfil
          </Link>
        )}

        {profile?.role === 'admin' && (
          <Link href="/admin" className={`mt-4 flex items-center gap-3 rounded-lg px-4 py-3 font-bold transition-colors ${pathname === '/admin' ? 'bg-red-50 text-red-700' : 'text-red-500 hover:bg-red-50 hover:text-red-700'}`}>
            👑 Panel de Control
          </Link>
        )}
      </nav>

      <div className="border-t border-slate-100 p-4">
        {loading ? (
          <div className="h-12 animate-pulse rounded-lg bg-slate-100"></div>
        ) : isLoggedIn ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-2">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={profile?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${profile?.full_name || 'U'}&backgroundColor=e2e8f0&textColor=475569`} 
                  alt="Avatar" 
                  className="h-full w-full object-cover" 
                />
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="truncate text-sm font-bold text-slate-900">{profile?.full_name || 'Usuario'}</span>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${profile?.role === 'admin' ? 'text-red-600' : 'text-green-600'}`}>
                  {profile?.role === 'admin' ? 'Administrador' : profile?.role || 'Cliente'}
                </span>
              </div>
            </div>
            {/* ÚNICO BOTÓN DE CERRAR SESIÓN DEL SISTEMA */}
            <button onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-50 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-100">
              Cerrar Sesión
            </button>
          </div>
        ) : (
          <Link href="/login" className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 py-2.5 text-sm font-bold text-white transition-colors hover:bg-green-700">
            Iniciar Sesión
          </Link>
        )}
      </div>
    </aside>
  );
}