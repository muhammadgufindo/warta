import type { Metadata } from 'next';
import { ListToolbar } from '@/components/ListToolbar';
import { Pagination } from '@/components/Pagination';
import { Avatar, EmptyRow, PageTitle } from '@/components/TableBits';
import { UserActions } from '@/components/UserActions';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { getMe } from '@/lib/me';
import type { AdminUser, DirectoryUser, PaginationMeta } from '@/lib/types';

export const metadata: Metadata = { title: 'Pengguna' };

type Search = { page?: string; q?: string; state?: string };

const STATUS = {
  unverified: { label: 'Belum verifikasi', badge: 'badge-warning' },
  active: { label: 'Aktif', badge: 'badge-success' },
} as const;

async function UsersTable({ params, isAdmin }: { params: Search; isAdmin: boolean }) {
  const page = params.page && /^[1-9]\d{0,4}$/.test(params.page) ? Number(params.page) : 1;
  const query = new URLSearchParams({ page: String(page) });
  if (params.q) query.set('q', params.q.slice(0, 100));
  if (isAdmin && (params.state === 'active' || params.state === 'unverified')) query.set('status', params.state);

  const result = isAdmin
    ? await apiOrFail<{ data: AdminUser[]; meta: PaginationMeta }>(`/api/admin/users?${query.toString()}`)
    : await apiOrFail<{ data: DirectoryUser[]; meta: PaginationMeta }>(`/api/users?${query.toString()}`);
  const users = result.data as (AdminUser | DirectoryUser)[];
  const linkQuery = new URLSearchParams();
  if (params.q) linkQuery.set('q', params.q);
  if (params.state) linkQuery.set('state', params.state);

  return (
    <>
      <ListToolbar
        placeholder={isAdmin ? 'Cari nama atau email' : 'Cari nama'}
        filters={isAdmin ? [{ name: 'state', label: 'Status', options: [['', 'Semua status'], ['active', 'Aktif'], ['unverified', 'Belum verifikasi']] }] : []}
      />
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr className="bg-base-200/60">
              <th>Pengguna</th>
              <th className="hidden sm:table-cell">Role</th>
              {isAdmin && <th className="hidden md:table-cell">Status</th>}
              <th className="hidden text-right sm:table-cell">Post</th>
              <th className="hidden lg:table-cell">Bergabung</th>
              {isAdmin && <th className="w-px text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <EmptyRow colSpan={isAdmin ? 6 : 4} text={params.q ? 'Tidak ada pengguna yang cocok.' : 'Belum ada pengguna.'} />
            ) : (
              users.map((user) => (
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
                    <span className={`badge badge-sm badge-soft ${user.role === 'admin' ? 'badge-accent' : 'badge-neutral'}`}>{user.role === 'admin' ? 'Admin' : 'Member'}</span>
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
                      <UserActions user={user} />
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-base-300 p-3">
        <Pagination meta={result.meta} basePath="/users" query={linkQuery.toString()} />
      </div>
    </>
  );
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [params, me] = await Promise.all([searchParams, getMe()]);
  const isAdmin = me.permissions.includes('users.view');

  return (
    <section className="space-y-6">
      <PageTitle title="Pengguna" subtitle={isAdmin ? 'Kelola akun: lihat status verifikasi dan hapus pengguna.' : 'Penulis yang sudah bergabung di Warta.'} />
      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
        <UsersTable params={params} isAdmin={isAdmin} />
      </div>
    </section>
  );
}
