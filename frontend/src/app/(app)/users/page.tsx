import type { Metadata } from 'next';
import { DataTable } from '@/components/DataTable';
import { ListToolbar } from '@/components/ListToolbar';
import { Avatar, PageTitle } from '@/components/TableBits';
import { UserActions } from '@/components/UserActions';
import { api, apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { getMe } from '@/lib/me';
import { ROLE_LABELS } from '@/lib/permissions';
import type { AdminUser, DirectoryUser, PaginationMeta, RolesPayload } from '@/lib/types';

export const metadata: Metadata = { title: 'Pengguna' };

type Search = { page?: string; q?: string; state?: string };

const STATUS = {
  unverified: { label: 'Belum verifikasi', badge: 'badge-warning' },
  active: { label: 'Aktif', badge: 'badge-success' },
} as const;

async function UsersTable({ params, isAdmin, canManageRoles }: { params: Search; isAdmin: boolean; canManageRoles: boolean }) {
  const page = params.page && /^[1-9]\d{0,4}$/.test(params.page) ? Number(params.page) : 1;
  const query = new URLSearchParams({ page: String(page) });
  if (params.q) query.set('q', params.q.slice(0, 100));
  if (isAdmin && (params.state === 'active' || params.state === 'unverified')) query.set('status', params.state);

  const [result, rolesResult] = await Promise.all([
    isAdmin
      ? apiOrFail<{ data: AdminUser[]; meta: PaginationMeta }>(`/api/admin/users?${query.toString()}`)
      : apiOrFail<{ data: DirectoryUser[]; meta: PaginationMeta }>(`/api/users?${query.toString()}`),
    // Choices for the role dialog; without them the Role button is simply not shown.
    canManageRoles ? api<{ data: RolesPayload }>('/api/admin/roles') : null,
  ]);
  const roles = rolesResult?.ok ? rolesResult.body.data.roles.map(({ code, name }) => ({ code, name })) : [];
  const users = result.data as (AdminUser | DirectoryUser)[];
  const linkQuery = new URLSearchParams();
  if (params.q) linkQuery.set('q', params.q);
  if (params.state) linkQuery.set('state', params.state);

  return (
    <DataTable
      toolbar={
        <ListToolbar
          placeholder={isAdmin ? 'Cari nama atau email' : 'Cari nama'}
          filters={isAdmin ? [{ name: 'state', label: 'Status', options: [['', 'Semua status'], ['active', 'Aktif'], ['unverified', 'Belum verifikasi']] }] : []}
        />
      }
      columns={[
        { label: 'Pengguna' },
        { label: 'Role', className: 'hidden sm:table-cell' },
        isAdmin && { label: 'Status', className: 'hidden md:table-cell' },
        { label: 'Post', className: 'hidden text-right sm:table-cell' },
        { label: 'Bergabung', className: 'hidden lg:table-cell' },
        isAdmin && { label: 'Aksi', className: 'w-px text-right' },
      ]}
      rows={users.length}
      empty={params.q ? 'Tidak ada pengguna yang cocok.' : 'Belum ada pengguna.'}
      pagination={{ meta: result.meta, basePath: '/users', query: linkQuery.toString() }}
    >
      {users.map((user) => (
        <tr key={user.id} className="hover:bg-base-200/50">
          <td>
            <span className="flex items-center gap-3">
              <Avatar name={user.name} />
              <span className="min-w-0">
                <span className="block font-semibold">{user.name}</span>
                {'email' in user && <span className="block break-all text-xs text-muted">{user.email}</span>}
              </span>
            </span>
          </td>
          <td className="hidden sm:table-cell">
            <span className={`badge badge-sm badge-soft ${user.role === 'admin' ? 'badge-accent' : 'badge-neutral'}`}>{ROLE_LABELS[user.role] ?? user.role}</span>
          </td>
          {isAdmin && 'status' in user && (
            <td className="hidden md:table-cell">
              <span className={`badge badge-sm badge-soft whitespace-nowrap ${STATUS[user.status].badge}`}>{STATUS[user.status].label}</span>
            </td>
          )}
          <td className="hidden text-right tabular-nums sm:table-cell">{user.posts_count}</td>
          <td className="hidden whitespace-nowrap text-sm text-muted lg:table-cell">{formatDate(user.created_at)}</td>
          {isAdmin && 'can' in user && (
            <td className="text-right">
              <UserActions user={user} roles={roles} />
            </td>
          )}
        </tr>
      ))}
    </DataTable>
  );
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [params, me] = await Promise.all([searchParams, getMe()]);
  const isAdmin = me.permissions.includes('users.view');
  const canManageRoles = me.permissions.includes('roles.manage');

  return (
    <section className="space-y-6">
      <PageTitle title="Pengguna" subtitle={isAdmin ? `Kelola akun: lihat status verifikasi${canManageRoles ? ', ganti role,' : ''} dan hapus pengguna.` : 'Penulis yang sudah bergabung di Warta.'} />
      <UsersTable params={params} isAdmin={isAdmin} canManageRoles={canManageRoles} />
    </section>
  );
}
