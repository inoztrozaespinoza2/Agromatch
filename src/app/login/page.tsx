"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { validateProfileName, validateSignupRole } from '@/lib/validations';

export default function LoginPage() {
  const router = useRouter();

  // Estado para alternar entre "Iniciar Sesión" y "Registrarse"
  const [isLogin, setIsLogin] = useState(true);

  // Estados del formulario
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('cliente');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsSummary, setShowTermsSummary] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      if (isLogin) {
        // --- 1. LÓGICA DE INICIO DE SESIÓN ---
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;
      } else {
        // --- 2. LÓGICA DE REGISTRO COMPATIBLE CON CONFIRM EMAIL ON Y OFF (H-05) ---
        const safeRole = validateSignupRole(role);
        const nameCheck = validateProfileName(fullName);
        if (!nameCheck.ok) {
          setError(nameCheck.error);
          setLoading(false);
          return;
        }
        if (!acceptedTerms) {
          setError('Debes aceptar los Términos y Condiciones y la Política de Privacidad para crear tu cuenta.');
          setLoading(false);
          return;
        }
        const trimmedName = nameCheck.data;

        const emailRedirectTo =
          typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;

        const termsAcceptedAt = new Date().toISOString();
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: trimmedName,
              role: safeRole,
              terms_accepted_at: termsAcceptedAt,
              terms_version: '2026-12-v1',
            },
            ...(emailRedirectTo ? { emailRedirectTo } : {}),
          },
        });

        if (signUpError) throw signUpError;

        // Cuando Confirm Email está activado y el correo ya existía, Supabase retorna identities vacío
        if (
          authData.user &&
          Array.isArray(authData.user.identities) &&
          authData.user.identities.length === 0
        ) {
          setError('Este correo ya se encuentra registrado. Intenta iniciar sesión.');
          setLoading(false);
          return;
        }

        // Caso A: Confirmación de correo activada en Auth remoto -> session es null (rol efectivo anon).
        // No intentamos INSERT en profiles como anon; el trigger trg_auth_user_create_profile crea
        // el perfil automáticamente al insertarse auth.users sin duplicados.
        if (!authData.session) {
          setInfoMessage(
            'Cuenta creada correctamente. Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.'
          );
          setPassword('');
          setIsLogin(true);
          setLoading(false);
          return;
        }

        // Caso B: Confirmación de correo desactivada -> session activa inmediata.
        // Verificamos de forma idempotente si el trigger ya creó el perfil antes de insertar.
        if (authData.user) {
          const { data: existingProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', authData.user.id)
            .maybeSingle();

          if (!existingProfile) {
            const { error: profileError } = await supabase.from('profiles').insert([
              {
                id: authData.user.id,
                full_name: trimmedName,
                role: safeRole,
              },
            ]);

            if (profileError && profileError.code !== '23505') {
              throw profileError;
            }
          }
        }
      }

      // --- 3. RUTEO INTELIGENTE POST-ACCESO ---
      // Sincronizamos cookies HttpOnly (access + refresh) verificadas en servidor y consultamos rol autoritativo
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        let verifiedRole: string | null = null;
        try {
          const sessionRes = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              access_token: session.access_token,
              ...(session.refresh_token ? { refresh_token: session.refresh_token } : {}),
            }),
          });
          if (sessionRes.ok) {
            const payload = (await sessionRes.json()) as { role?: string };
            verifiedRole = payload.role ?? null;
          }
        } catch {
          // Respaldo de lectura directa del propio perfil
        }

        if (!verifiedRole) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .single();
          verifiedRole = profile?.role ?? null;
        }

        if (verifiedRole === 'admin') {
          router.push('/admin');
        } else if (verifiedRole === 'productor') {
          router.push('/dashboard');
        } else {
          router.push('/');
        }
        router.refresh();
      }
    } catch (err) {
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
            onClick={() => {
              setIsLogin(true);
              setError(null);
            }}
            className={`w-1/2 rounded-md py-2 text-sm font-bold transition-colors ${isLogin ? 'bg-white text-green-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Ingresar
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLogin(false);
              setError(null);
              setInfoMessage(null);
            }}
            className={`w-1/2 rounded-md py-2 text-sm font-bold transition-colors ${!isLogin ? 'bg-white text-green-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Registrarse
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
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

          {!isLogin && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  required
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-green-600 focus:ring-green-500"
                />
                <span>
                  Acepto los{' '}
                  <button
                    type="button"
                    onClick={() => setShowTermsSummary((prev) => !prev)}
                    className="font-bold text-green-700 underline hover:text-green-800"
                  >
                    Términos de Uso y Política de Privacidad
                  </button>{' '}
                  de AgroMatch (moderación anti-fraude del chat, comercio electrónico DS N.° 6/2021, Ley N.° 19.628 y adecuación Ley N.° 21.719).
                </span>
              </label>

              {showTermsSummary && (
                <ul className="mt-3 space-y-1.5 border-t border-slate-200 pt-2.5 text-[11px] leading-relaxed text-slate-600">
                  <li>• <strong>Chat protegido:</strong> No está permitido intercambiar teléfonos, correos ni redes sociales antes de confirmar el pago en la plataforma (Art. 19 N.° 21 CPR).</li>
                  <li>• <strong>Pagos externos regulados:</strong> AgroMatch no custodia fondos de terceros (Art. 39 Ley General de Bancos); los cobros operan vía pasarela externa (Transbank Webpay Sandbox en pruebas).</li>
                  <li>• <strong>Bienes perecibles:</strong> Las frutas y hortalizas frescas están excluidas del derecho a retracto de 10 días (Art. 3° bis letra b, Ley N.° 19.496).</li>
                  <li>• <strong>Privacidad:</strong> Sus datos se tratan conforme a Ley N.° 19.628 y estándares Ley N.° 21.719 (vigencia 15-10-2027 según Ley N.° 21.855).</li>
                </ul>
              )}
            </div>
          )}

          {infoMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
              {infoMessage}
            </div>
          )}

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
              : isLogin
                ? 'Entrar a mi cuenta'
                : 'Crear mi cuenta'}
          </button>
        </form>
      </div>
    </main>
  );
}
