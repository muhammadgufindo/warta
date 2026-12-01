import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { ListToolbar } from '@/components/ListToolbar';
import { Pagination } from '@/components/Pagination';
import { PostRowActions } from '@/components/PostRowActions';
import { StatusAlert } from '@/components/StatusAlert';
import { UserActions } from '@/components/UserActions';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { getMe, getStats } from '@/lib/me';
import type { AdminUser, DirectoryUser, PaginationMeta, Post, Stats } from '@/lib/types';

export const metadata: Metadata = { title: 'Dashboard' };

type Search = { tab?: string; page?: string; status?: string; q?: string; mine?: string; drafts?: string; has_image?: string; sort?: string; state?: string };

const dayFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function initials(name: string): string {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary" aria-hidden="true">
      {initials(name)}
    </span>
  );
}

// Hero card: total posts with a bar per day for the last two weeks, plus the supporting numbers.
function Overview({ stats }: { stats: Stats }) {
  const max = Math.max(1, ...stats.posts_daily.map((day) => day.count));
  const last = stats.posts_daily.length - 1;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="rounded-box bg-primary p-6 text-primary-content" aria-label="Ringkasan post">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-primary-content/80">Total post</p>
            <p className="mt-1 text-4xl font-bold tabular-nums">{stats.posts_total.toLocaleString('id-ID')}</p>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">14 hari terakhir</span>
        </div>

        <div className="mt-6 flex h-24 items-end gap-1.5" role="img" aria-label="Jumlah post per hari selama 14 hari terakhir">
          {stats.posts_daily.map((day) => (
            <div key={day.date} className="group relative flex-1">
              <div
                className={`rounded-t-md transition-colors ${day.count ? 'bg-white/85 group-hover:bg-white' : 'bg-white/20'}`}
                style={{ height: `${Math.max(6, (day.count / max) * 96)}px` }}
              />
              <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[11px] text-white group-hover:block">
                {day.count} post
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-primary-content/75">
          <span>{dayFormatter.format(new Date(stats.posts_daily[0]?.date ?? Date.now()))}</span>
          <span>{dayFormatter.format(new Date(stats.posts_daily[last]?.date ?? Date.now()))}</span>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-white/20 pt-4">
          <div>
            <dt className="text-xs text-primary-content/75">Post saya</dt>
            <dd className="text-lg font-bold tabular-nums">{stats.my_posts.toLocaleString('id-ID')}</dd>
          </div>
          <div>
            <dt className="text-xs text-primary-content/75">Draf saya</dt>
            <dd className="text-lg font-bold tabular-nums">{stats.my_drafts.toLocaleString('id-ID')}</dd>
          </div>
          <div>
            <dt className="text-xs text-primary-content/75">Pengguna</dt>
            <dd className="text-lg font-bold tabular-nums">{stats.users_total.toLocaleString('id-ID')}</dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <Link href="/posts/new" scroll={false} className="group flex flex-col justify-between rounded-box border border-base-300 bg-base-100 p-5 transition-colors hover:border-primary/40">
          <span className="flex items-center gap-2 text-sm text-muted">
            <Icon name="pencil" />
            Tulisan Anda
          </span>
          <span className="mt-3 text-3xl font-bold tabular-nums">
            {stats.my_posts.toLocaleString('id-ID')}
            {stats.my_drafts > 0 && <span className="ml-2 text-sm font-semibold text-muted">+{stats.my_drafts} draf</span>}
          </span>
          <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Tulis post baru
            <Icon name="next" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
        <Link href="/posts?tab=users" className="group flex flex-col justify-between rounded-box border border-base-300 bg-base-100 p-5 transition-colors hover:border-primary/40">
          <span className="flex items-center gap-2 text-sm text-muted">
            <Icon name="user" />
            Pengguna aktif
          </span>
          <span className="mt-3 text-3xl font-bold tabular-nums">{stats.users_total.toLocaleString('id-ID')}</span>
          <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Lihat pengguna
            <Icon name="next" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-14 text-center text-sm text-muted">{text}</td>
    </tr>
  );
}

async function PostsTable({ params }: { params: Search }) {
  const page = params.page && /^[1-9]\d{0,4}$/.test(params.page) ? Number(params.page) : 1;
  const query = new URLSearchParams({ page: String(page) });
  if (params.q) query.set('q', params.q.slice(0, 100));
  if (params.mine === '1') query.set('mine', '1');
  if (params.drafts === '1') query.set('drafts', '1');
  if (params.has_image === '1' || params.has_image === '0') query.set('has_image', params.has_image);
  if (params.sort === 'oldest' || params.sort === 'title') query.set('sort', params.sort);

  const { data: posts, meta } = await apiOrFail<{ data: Post[]; meta: PaginationMeta }>(`/api/posts?${query.toString()}`);
  if (posts.length === 0 && meta.total > 0) {
    query.set('page', String(meta.last_page));
    redirect(`/posts?${query.toString()}`);
  }
  query.delete('page');

  return (
    <>
      <ListToolbar
        placeholder="Cari judul atau isi post"
        filters={[
          { name: 'drafts', label: 'Status', options: [['', 'Terbit'], ['1', 'Draf saya']] },
          { name: 'mine', label: 'Penulis', options: [['', 'Semua penulis'], ['1', 'Milik saya']] },
          { name: 'has_image', label: 'Gambar', options: [['', 'Semua post'], ['1', 'Dengan gambar'], ['0', 'Tanpa gambar']] },
          { name: 'sort', label: 'Urutkan', options: [['', 'Terbaru'], ['oldest', 'Terlama'], ['title', 'Judul A–Z']] },
        ]}
      />
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr className="bg-base-200/60">
              <th>Post</th>
              <th className="hidden md:table-cell">Penulis</th>
              <th className="hidden lg:table-cell">Tanggal</th>
              <th className="w-px text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {posts.length === 0 ? (
              <EmptyRow colSpan={4} text={params.drafts === '1' && !params.q ? 'Belum ada draf.' : params.q || params.mine || params.has_image ? 'Tidak ada post yang cocok dengan filter.' : 'Belum ada post.'} />
            ) : (
              posts.map((post) => (
                <tr key={post.id} className="hover:bg-base-200/50">
                  <td className="min-w-64">
                    <div className="flex items-center gap-3">
                      {post.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API
                        <img src={post.image.thumb_url} alt="" width={48} height={48} loading="lazy" decoding="async" className="size-12 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-base-200 text-muted" aria-hidden="true">
                          <Icon name="image" className="size-4" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <Link href={`/posts/${post.id}`} className="font-semibold hover:text-primary">
                          {post.title}
                        </Link>
                        {post.status === 'draft' && <span className="badge badge-warning badge-soft badge-sm ml-2 align-middle">Draf</span>}
                        {post.excerpt && <p className="line-clamp-1 max-w-xl text-xs text-muted">{post.excerpt}</p>}
                        <p className="mt-0.5 text-xs text-muted md:hidden">{post.author.name} · {formatDate(post.created_at)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden whitespace-nowrap md:table-cell">
                    <span className="flex items-center gap-2">
                      <Avatar name={post.author.name} />
                      <span className="text-sm font-medium">{post.author.name}</span>
                      {post.can.update && <span className="badge badge-primary badge-soft badge-sm">Anda</span>}
                    </span>
                  </td>
                  <td className="hidden whitespace-nowrap text-sm text-muted lg:table-cell">{formatDate(post.created_at)}</td>
                  <td className="text-right">
                    <PostRowActions id={post.id} title={post.title} canUpdate={post.can.update} canDelete={post.can.delete} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-base-300 p-3">
        <Pagination meta={meta} query={query.toString()} />
      </div>
    </>
  );
}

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
  const linkQuery = new URLSearchParams({ tab: 'users' });
  if (params.q) linkQuery.set('q', params.q);
  if (params.state) linkQuery.set('state', params.state);

  return (
    <>
      <ListToolbar
        placeholder={isAdmin ? 'Cari nama atau email' : 'Cari nama'}
        keep={['tab']}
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
        <Pagination meta={result.meta} query={linkQuery.toString()} />
      </div>
    </>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const tab = params.tab === 'users' ? 'users' : 'posts';
  const [me, stats] = await Promise.all([getMe(), getStats()]);
  const isAdmin = me.permissions.includes('users.view');

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-[1.75rem]">Dashboard</h1>
          <p className="text-sm text-muted">Halo, {me.name.split(' ')[0]}.</p>
        </div>
        <Link href="/posts/new" scroll={false} className="btn btn-primary">
          <Icon name="plus" />
          Tulis post
        </Link>
      </header>

      <StatusAlert status={params.status} />

      <Overview stats={stats} />

      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
        <div role="tablist" aria-label="Data" className="tabs tabs-border px-3 pt-2">
          <Link role="tab" href="/posts" aria-selected={tab === 'posts'} className={`tab gap-2 ${tab === 'posts' ? 'tab-active font-semibold' : ''}`}>
            <Icon name="grid" />
            Post
            <span className="badge badge-sm">{stats.posts_total}</span>
          </Link>
          <Link role="tab" href="/posts?tab=users" aria-selected={tab === 'users'} className={`tab gap-2 ${tab === 'users' ? 'tab-active font-semibold' : ''}`}>
            <Icon name="user" />
            Pengguna
            <span className="badge badge-sm">{stats.users_total}</span>
          </Link>
        </div>
        {tab === 'users' ? <UsersTable params={params} isAdmin={isAdmin} /> : <PostsTable params={params} />}
      </div>
    </section>
  );
}
