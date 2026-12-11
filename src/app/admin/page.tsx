import { redirect } from 'next/navigation';
import AdminDashboardClient, {
  type AdminProduct,
  type AdminProfile,
} from '@/components/AdminDashboardClient';
import {
  createServiceRoleClient,
  verifyServerAdminSession,
} from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

const ADMIN_QUERY_LIMIT = 200;

/**
 * Server Component protegido: verifica sesión JWT y rol 'admin' en el servidor
 * antes de consultar o entregar cualquier información administrativa.
 */
export default async function AdminPage() {
  const adminCheck = await verifyServerAdminSession();

  if (!adminCheck.ok) {
    redirect(adminCheck.status === 401 ? '/login' : '/');
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    redirect('/');
  }

  const [usersResult, productsResult] = await Promise.all([
    supabaseAdmin
      .from('profiles')
      .select('id, full_name, avatar_url, role')
      .neq('id', adminCheck.user.userId)
      .order('created_at', { ascending: false })
      .limit(ADMIN_QUERY_LIMIT),
    supabaseAdmin
      .from('products')
      .select('id, name, profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(ADMIN_QUERY_LIMIT),
  ]);

  if (usersResult.error) {
    console.error('AdminPage profiles query error:', usersResult.error.message);
  }
  if (productsResult.error) {
    console.error('AdminPage products query error:', productsResult.error.message);
  }

  const normalizedProducts: AdminProduct[] = (productsResult.data ?? []).map((row) => {
    const rawProfiles = (row as { profiles?: unknown }).profiles;
    const profileObj = Array.isArray(rawProfiles)
      ? (rawProfiles[0] as { full_name?: string | null } | undefined)
      : (rawProfiles as { full_name?: string | null } | null | undefined);
    return {
      id: String(row.id),
      name: String(row.name),
      profiles: profileObj ? { full_name: profileObj.full_name ?? null } : null,
    };
  });

  return (
    <AdminDashboardClient
      initialUsers={(usersResult.data ?? []) as AdminProfile[]}
      initialProducts={normalizedProducts}
      usersError={usersResult.error ? 'No fue posible cargar los perfiles registrados.' : null}
      productsError={productsResult.error ? 'No fue posible cargar las cosechas publicadas.' : null}
    />
  );
}
