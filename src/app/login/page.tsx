"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { validateSignupRole } from '@/lib/validations';

export default function LoginPage() {
  const router = useRouter();
  
  // Estado para alternar entre "Iniciar Sesión" y "Registrarse"
  const [isLogin, setIsLogin] = useState(true); 
  
  // Estados del formulario
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('cliente'); 
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        // --- 1. LÓGICA DE INICIO DE SESIÓN ---
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;

      } else {
        // --- 2. LÓGICA DE REGISTRO ---
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });

        if (signUpError) throw signUpError;

        // Si el registro es exitoso, guardamos su perfil y rol
        const safeRole = validateSignupRole(role);
        const trimmedName = fullName.trim();
        if (!trimmedName) {
          setError('Por favor ingresa tu nombre completo.');
          setLoading(false);
          return;
        }

        if (authData.user) {
          const { error: profileError } = await supabase.from('profiles').insert([
            {
              id: authData.user.id,
              full_name: trimmedName,
              role: safeRole,
            }
          ]);

          if (profileError) throw profileError;
        }
      }

      // --- 3. RUTEO INTELIGENTE POST-ACCESO ---
      // Consultamos el rol del usuario que acaba de entrar
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .single();

        // Si es productor, va a su panel. Si es cliente, va a comprar al inicio.
        if (profile?.role === 'productor') {
          router.push('/dashboard');
        } else {
          router.push('/'); 
        }
        router.refresh();
      }

    } catch (err) {
      // Solución limpia de TypeScript
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error inesperado');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-extrabold text-green-700">AgroMatch</h1>
          <p className="mt-2 text-sm text-slate-500">Conectando el campo con la ciudad</p>
        </div>

        {/* Pestañas para cambiar entre Login y Registro */}
        <div className="mb-8 flex justify-center rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`w-1/2 rounded-md py-2 text-sm font-bold transition-colors ${isLogin ? 'bg-white text-green-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Ingresar
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`w-1/2 rounded-md py-2 text-sm font-bold transition-colors ${!isLogin ? 'bg-white text-green-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Registrarse
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Si está en modo REGISTRO, mostramos el Nombre y el Rol */}
          {!isLogin && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700">Nombre Completo</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 p-3 text-slate-900 shadow-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="Ej: María José Verdugo"
                  required={!isLogin}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">¿Qué harás en AgroMatch?</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 p-3 text-slate-900 shadow-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
                >
                  <option value="cliente">Quiero comprar productos 🛒</option>
                  <option value="productor">Quiero vender mis cosechas 🚜</option>
                </select>
              </div>
            </>
          )}

          {/* Campos de Correo y Contraseña (Siempre visibles) */}
          <div>
            <label className="block text-sm font-medium text-slate-700">Correo Electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 p-3 text-slate-900 shadow-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              placeholder="tu@correo.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 p-3 text-slate-900 shadow-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-green-600 py-3 font-bold text-white transition-colors hover:bg-green-700 disabled:bg-green-300"
          >
            {loading 
              ? 'Procesando...' 
              : isLogin ? 'Entrar a mi cuenta' : 'Crear mi cuenta'}
          </button>
        </form>
      </div>
    </main>
  );
}
