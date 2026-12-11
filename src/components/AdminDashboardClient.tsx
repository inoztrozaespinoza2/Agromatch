"use client";

import { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { getLocalInitialsAvatar } from '@/lib/avatar';

export interface AdminProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
}

export interface AdminProduct {
  id: string;
  name: string;
  profiles: { full_name: string | null } | null;
}

interface AdminDashboardClientProps {
  initialUsers: AdminProfile[];
  initialProducts: AdminProduct[];
  usersError?: string | null;
  productsError?: string | null;
}

export default function AdminDashboardClient({
  initialUsers,
  initialProducts,
  usersError = null,
  productsError = null,
}: AdminDashboardClientProps) {
  const [users, setUsers] = useState<AdminProfile[]>(initialUsers);
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (
      !window.confirm(
        `⚠️ PELIGRO: ¿Estás seguro de que quieres eliminar a ${userName} y TODOS sus datos?`
      )
    ) {
      return;
    }

    setBusyId(userId);
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      const data = (await response.json()) as { success?: boolean; error?: string };

      if (!response.ok || !data.success) {
        alert('Error al eliminar usuario: ' + (data.error || 'No autorizado'));
        return;
      }

      alert(`Usuario ${userName} eliminado del sistema.`);
      setUsers((prevUsers) => prevUsers.filter((u) => u.id !== userId));
    } catch {
      alert('Error de red al intentar eliminar el usuario.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    if (!window.confirm(`¿Eliminar definitivamente el producto: ${productName}?`)) return;

    setBusyId(productId);
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      });
      const data = (await response.json()) as { success?: boolean; error?: string };

      if (!response.ok || !data.success) {
        alert('Error al eliminar producto: ' + (data.error || 'No autorizado'));
        return;
      }

      setProducts((prevProducts) => prevProducts.filter((p) => p.id !== productId));
    } catch {
      alert('Error de red al intentar eliminar la cosecha.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans sm:flex-row">
      <Sidebar />
      <main className="flex-1 p-4 sm:ml-64 sm:p-8 text-slate-800">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
            <h1 className="text-2xl font-black text-red-700">👑 Panel de Administración</h1>
            <p className="text-sm font-medium text-red-600">
              Sesión administrativa verificada en servidor. Las operaciones de moderación requieren autorización activa.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* LISTA DE USUARIOS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-bold text-slate-900">
                Usuarios Registrados ({users.length})
              </h2>
              {usersError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
                  {usersError}
                </div>
              )}
              <div className="space-y-3">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 overflow-hidden rounded-full border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={u.avatar_url || getLocalInitialsAvatar(u.full_name)}
                          alt="avatar"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{u.full_name || 'Sin nombre'}</p>
                        <p className="text-xs uppercase text-slate-500">{u.role}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteUser(u.id, u.full_name || 'Usuario')}
                      disabled={busyId === u.id}
                      className="rounded bg-red-100 px-3 py-1 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50"
                    >
                      {busyId === u.id ? 'Eliminando...' : 'Eliminar'}
                    </button>
                  </div>
                ))}
                {!usersError && users.length === 0 && (
                  <p className="text-sm text-slate-500">No hay otros usuarios.</p>
                )}
              </div>
            </div>

            {/* LISTA DE COSECHAS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-bold text-slate-900">
                Todas las Cosechas ({products.length})
              </h2>
              {productsError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
                  {productsError}
                </div>
              )}
              <div className="space-y-3">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div>
                      <p className="font-bold text-slate-900 line-clamp-1">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        De: {p.profiles?.full_name || 'Productor'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      disabled={busyId === p.id}
                      className="rounded bg-red-100 px-3 py-1 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50"
                    >
                      {busyId === p.id ? 'Borrando...' : 'Borrar'}
                    </button>
                  </div>
                ))}
                {!productsError && products.length === 0 && (
                  <p className="text-sm text-slate-500">No hay cosechas publicadas.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
