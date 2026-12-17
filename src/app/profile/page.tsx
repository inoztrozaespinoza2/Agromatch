"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/infrastructure/database/supabaseClient';
import { validateImageFile } from '@/lib/imageUpload';
import { validateProfileName } from '@/lib/validations';
import { getLocalInitialsAvatar } from '@/lib/avatar';
import { User } from '@supabase/supabase-js';
import Sidebar from '@/components/Sidebar'; 

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [role, setRole] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      setUser(session.user);

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, avatar_url, role')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        setFullName(profile.full_name || '');
        setAvatarUrl(profile.avatar_url || '');
        const roleLabel =
          profile.role === 'admin'
            ? 'Administrador'
            : profile.role === 'productor'
              ? 'Productor'
              : 'Comprador';
        setRole(roleLabel);
      }
      setLoading(false);
    };

    loadProfile();
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const nameCheck = validateProfileName(fullName);
    if (!nameCheck.ok) {
      alert(nameCheck.error);
      return;
    }
    setIsSaving(true);

    let finalAvatarUrl = avatarUrl;

    if (avatarFile) {
      const imageCheck = validateImageFile(avatarFile);
      if (!imageCheck.ok) {
        alert(imageCheck.error);
        setIsSaving(false);
        return;
      }
      const fileExt = imageCheck.ext;
      const fileName = `${user.id}_${crypto.randomUUID()}.${fileExt}`;
      const filePath = `perfiles/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, avatarFile);

      if (uploadError) {
        alert("Error al subir foto: " + uploadError.message);
        setIsSaving(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      finalAvatarUrl = publicUrl;
    }

    const { error } = await supabase.from('profiles').update({ 
      full_name: nameCheck.data,
      avatar_url: finalAvatarUrl
    }).eq('id', user.id);

    setIsSaving(false);

    if (error) {
      alert("Error al guardar: " + error.message);
    } else {
      setAvatarUrl(finalAvatarUrl);
      setAvatarFile(null);
      alert("¡Perfil actualizado con éxito!");
      window.location.reload(); 
    }
  };

  // 🔥 NUEVA FUNCIÓN: ELIMINAR CUENTA 🔥
  const handleDeleteAccount = async () => {
    const isConfirmed = window.confirm(
      "⚠️ ADVERTENCIA: ¿Estás completamente seguro de que quieres eliminar tu cuenta?\n\nEsta acción es irreversible. Se borrarán para siempre tus datos, tus conversaciones y todas las cosechas que hayas publicado."
    );

    if (!isConfirmed) return;

    setIsSaving(true);

    // Llamamos a la función SQL que creamos en Supabase
    const { error } = await supabase.rpc('delete_own_account');

    if (error) {
      alert("Hubo un error al intentar eliminar la cuenta: " + error.message);
      setIsSaving(false);
    } else {
      // Limpiamos también las cookies HttpOnly del servidor junto al cierre local
      await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => undefined);
      await supabase.auth.signOut();
      alert("Tu cuenta y todos tus datos han sido eliminados correctamente de AgroMatch.");
      router.push('/');
      router.refresh();
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><p className="font-bold text-slate-500">Cargando perfil...</p></div>;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      
      <Sidebar />

      <main className="flex-1 p-4 sm:ml-64 sm:p-8 text-slate-800">
        <div className="mx-auto max-w-2xl">
          
          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-bold text-green-700">Mi Perfil</h1>
            <p className="text-sm text-slate-500">Actualiza tus datos y tu foto</p>
          </div>

          {/* TARJETA DE EDICIÓN */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
            <form onSubmit={handleSave} className="space-y-8">
              
              <div className="flex flex-col items-center justify-center gap-4 border-b border-slate-100 pb-8 sm:flex-row sm:justify-start sm:gap-8">
                <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-white bg-slate-100 shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={avatarFile ? URL.createObjectURL(avatarFile) : (avatarUrl || getLocalInitialsAvatar(fullName))} 
                    alt="Avatar" 
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="text-center sm:text-left">
                  <h3 className="mb-2 font-bold text-slate-700">Foto de Perfil</h3>
                  <input 
                    type="file" 
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setAvatarFile(e.target.files ? e.target.files[0] : null)}
                    className="w-full max-w-xs text-sm text-slate-500 file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700 hover:file:bg-green-100" 
                  />
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Nombre Completo</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-green-500" />
                </div>
                
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Correo Electrónico</label>
                  <input type="email" disabled value={user?.email || ''} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-500 outline-none" />
                  <p className="mt-1 text-xs text-slate-400">El correo no se puede modificar.</p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Tipo de Cuenta</label>
                  <input type="text" disabled value={role} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-semibold text-slate-500 outline-none" />
                </div>
              </div>

              <button type="submit" disabled={isSaving} className="w-full rounded-lg bg-green-600 py-3 font-bold text-white transition-colors hover:bg-green-700 disabled:bg-green-300">
                {isSaving ? 'Guardando cambios...' : 'Guardar Perfil'}
              </button>
            </form>
          </div>

          {/* 🔥 ZONA DE PELIGRO 🔥 */}
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 sm:p-10">
            <h2 className="mb-2 text-xl font-bold text-red-700">Zona de Peligro</h2>
            <p className="mb-6 text-sm text-red-600">
              Eliminar tu cuenta borrará permanentemente toda tu información, incluyendo tus chats, perfil y las cosechas que hayas publicado. Esta acción no se puede deshacer.
            </p>
            <button 
              onClick={handleDeleteAccount}
              disabled={isSaving}
              className="w-full rounded-lg bg-red-600 py-3 font-bold text-white transition-colors hover:bg-red-700 disabled:bg-red-300 sm:w-auto sm:px-8"
            >
              {isSaving ? 'Procesando...' : 'Eliminar mi cuenta definitivamente'}
            </button>
          </div>

        </div>
      </main>
    </div>
  );
}