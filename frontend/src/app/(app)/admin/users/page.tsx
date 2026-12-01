import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { UserActions } from '@/components/UserActions';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { getMe } from '@/lib/me';
import type { AdminUser, PaginationMeta } from '@/lib/types';

export const metadata: Metadata = { title: 'Pengguna' };

const TABS = {
  pending: 'Menunggu persetujuan',
  unverified: 'Belum verifikasi',
  active: 'Aktif',
  all: 'Semua',
} as const;
type Tab = keyof typeof TABS;

const STATUS = {
  pending: { label: 'Menunggu', badge: 'badge-warning' },
  unverified: { label: 'Belum verifikasi', badge: 'badge-ghost' },
  active: { label: 'Aktif', badge: 'badge-success' },
} as const;

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const params = await searchParams;
  const me = await getMe();

  if (!me.permissions.includes('users.view')) {
    return (
      <div role="alert" className="alert alert-warning alert-soft">
        <Icon name="alert" className="size-5" />
        <span>Halaman ini hanya untuk admin.</span>
      </div>
    );
  }

  const tab: Tab = params.status && params.status in TABS ? (params.status as Tab) : 'pending';
  const page = params.page && /^[1-9]\d{0,4}$/.test(params.page) ? Number(params.page) : 1;
  const { data: users, meta } = await apiOrFail<{ data: AdminUser[]; meta: PaginationMeta }>(`/api/admin/users?status=${tab}&page=${page}`);
  const href = (next: { status?: Tab; page?: number }) => `/admin/users?status=${next.status ?? tab}&page=${next.page ?? 1}`;

  return (
    <section className="space-y-8">
      <PageHeader kicker={`${meta.total} akun · ${TABS[tab].toLowerCase()}`} title="Pengguna" />
      <p className="-mt-4 text-sm text-muted">Setujui pendaftar yang sudah memverifikasi email, atau hapus akun beserta seluruh post-nya.</p>

      <div role="tablist" className="tabs tabs-box tabs-sm w-full flex-nowrap overflow-x-auto sm:w-fit">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <Link key={key} role="tab" href={href({ status: key })} aria-selected={key === tab} className={`tab whitespace-nowrap ${key === tab ? 'tab-active' : ''}`}>
            {TABS[key]}
          </Link>
        ))}
      </div>

      {users.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-14 text-center">
          <Icon name="user" className="size-8 text-base-content/40" />
          <h2 className="font-semibold">Tidak ada pengguna</h2>
          <p className="text-sm text-muted">Belum ada akun dengan status “{TABS[tab]}”.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Pengguna</th>
                <th>Status</th>
                <th className="hidden md:table-cell">Terdaftar</th>
                <th className="hidden sm:table-cell text-right">Post</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="font-medium">{user.name}</div>
                    <div className="text-xs text-muted break-all">{user.email}</div>
                    {user.role === 'admin' && <span className="badge badge-accent badge-soft badge-xs mt-1">Admin</span>}
                  </td>
                  <td>
                    <span className={`badge badge-soft badge-sm whitespace-nowrap ${STATUS[user.status].badge}`}>{STATUS[user.status].label}</span>
                  </td>
                  <td className="hidden whitespace-nowrap font-mono text-xs md:table-cell">{formatDate(user.created_at)}</td>
                  <td className="hidden text-right tabular-nums sm:table-cell">{user.posts_count}</td>
                  <td>
                    <UserActions user={user} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta.last_page > 1 && (
        <nav aria-label="Navigasi halaman" className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">Menampilkan {meta.from}–{meta.to} dari {meta.total}</p>
          <div className="join">
            <Link href={href({ page: Math.max(1, meta.current_page - 1) })} className={`join-item btn btn-sm ${meta.current_page <= 1 ? 'btn-disabled' : ''}`} aria-label="Halaman sebelumnya">
              <Icon name="back" />
            </Link>
            <span className="join-item btn btn-sm pointer-events-none">{meta.current_page} / {meta.last_page}</span>
            <Link href={href({ page: Math.min(meta.last_page, meta.current_page + 1) })} className={`join-item btn btn-sm ${meta.current_page >= meta.last_page ? 'btn-disabled' : ''}`} aria-label="Halaman berikutnya">
              <Icon name="next" />
            </Link>
          </div>
        </nav>
      )}
    </section>
  );
}
