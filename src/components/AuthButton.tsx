"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/infrastructure/database/supabaseClient';

export default function AuthButton() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div className="h-10 w-32"></div>;

  if (isLoggedIn) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link 
          href="/dashboard" 
          className="inline-block rounded-lg bg-slate-800 px-6 py-2.5 font-bold text-white shadow-sm transition-colors hover:bg-slate-900"
        >
          Ir a Mi Panel (Mensajes)
        </Link>
        <Link 
          href="/profile" 
          className="inline-block rounded-lg border border-slate-300 bg-white px-6 py-2.5 font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          Editar Perfil
        </Link>
      </div>
    );
  }

  return (
    <Link 
      href="/login" 
      className="inline-block rounded-lg bg-green-600 px-6 py-2.5 font-bold text-white shadow-sm transition-colors hover:bg-green-700"
    >
      Iniciar Sesión / Registrarse
    </Link>
  );
}