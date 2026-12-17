"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { getLocalInitialsAvatar } from '@/lib/avatar';
import { useRouter, usePathname } from 'next/navigation';

interface SidebarProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
}

interface ServerSessionStatus {
  authenticated?: boolean;
  user?: {
    userId: string;
    email: string | null;
    role: string;
  };
}

async function syncServerSessionCookie(
  session: { access_token: string; refresh_token?: string | null } | null
): Promise<void> {
  try {
    if (session?.access_token) {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: session.access_token,
          ...(session.refresh_token ? { refresh_token: session.refresh_token } : {}),
        }),
      });
    } else {
      await fetch('/api/auth/session', { method: 'DELETE' });
    }
  } catch {
    // Fallo de red no bloquea la sesión local del cliente
  }
}

async function fetchServerSessionStatus(): Promise<ServerSessionStatus | null> {
  try {
    const res = await fetch('/api/auth/session', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as ServerSessionStatus;
  } catch {
    return null;
  }
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<SidebarProfile | null>(null);
  const explicitLogoutRef = useRef(false);

  useEffect(() => {
    const applyServerFallbackSession = async () => {
      const serverCheck = await fetchServerSessionStatus();
      if (serverCheck?.authenticated && serverCheck.user) {
        setIsLoggedIn(true);
        setProfile({
          id: serverCheck.user.userId,
          full_name: serverCheck.user.email ?? 'Administrador',
          avatar_url: null,
          role: serverCheck.user.role,
        });
        return true;
      }
      return false;
    };

    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        setIsLoggedIn(true);
        void syncServerSessionCookie({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });
        const { data } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url, role')
          .eq('id', session.user.id)
          .single();
        setProfile((data as SidebarProfile | null) ?? null);
      } else {
        const hasServerSession = await applyServerFallbackSession();
        if (!hasServerSession) {
          setIsLoggedIn(false);
          setProfile(null);
        }
      }
      setLoading(false);
    };

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        if (event === 'SIGNED_OUT') {
          if (explicitLogoutRef.current) {
            setIsLoggedIn(false);
            setProfile(null);
          } else {
            void (async () => {
              const stillActive = await applyServerFallbackSession();
              if (!stillActive) {
                setIsLoggedIn(false);
                setProfile(null);
              }
            })();
          }
        }
      } else {
        setIsLoggedIn(true);
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          void syncServerSessionCookie({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          });
        }
        if (event === 'SIGNED_IN') {
          void (async () => {
            const { data } = await supabase
              .from('profiles')
              .select('id, full_name, avatar_url, role')
              .eq('id', session.user.id)
              .maybeSingle();
            if (data) setProfile(data as SidebarProfile);
          })();
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // SEGURIDAD: El cierre de sesión NUNCA modifica roles en base de datos.
  // Solo revoca las cookies HttpOnly del servidor y cierra la sesión JWT en Supabase Auth.
  const handleLogout = async () => {
    explicitLogoutRef.current = true;
    try {
      await syncServerSessionCookie(null);
      await supabase.auth.signOut();
      setIsLoggedIn(false);
      setProfile(null);
      router.push('/');
      router.refresh();
    } finally {
      explicitLogoutRef.current = false;
    }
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
            📭 Mi Panel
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
                  src={profile?.avatar_url || getLocalInitialsAvatar(profile?.full_name)} 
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
