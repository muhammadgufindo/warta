import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DeletePostButton } from '@/components/DeletePostButton';
import { Icon, type IconName } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { StatusAlert } from '@/components/StatusAlert';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { getStats } from '@/lib/me';
import type { PaginationMeta, Post } from '@/lib/types';

export const metadata: Metadata = { title: 'Semua post' };

function StatCard({ icon, label, value, href, tone }: { icon: IconName; label: string; value: number; href?: string; tone: string }) {
  const body = (
    <>
      <span className={`grid size-11 place-items-center rounded-2xl ${tone}`}>
        <Icon name={icon} className="size-5" />
      </span>
      <span>
        <span className="block text-2xl font-bold tabular-nums leading-tight">{value.toLocaleString('id-ID')}</span>
        <span className="block text-sm text-muted">{label}</span>
      </span>
    </>
  );
  const className = 'flex items-center gap-4 rounded-box border border-base-300 bg-base-100 p-5';
  return href ? (
    <Link href={href} className={`${className} transition-colors hover:border-primary/40`}>{body}</Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function initials(name: string): string {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ page?: string; status?: string }> }) {
  const { page: rawPage, status } = await searchParams;
  const page = rawPage && /^[1-9]\d{0,4}$/.test(rawPage) ? Number(rawPage) : 1;
  const [{ data: posts, meta }, stats] = await Promise.all([
    apiOrFail<{ data: Post[]; meta: PaginationMeta }>(`/api/posts?page=${page}`),
    getStats(),
  ]);

  if (posts.length === 0 && meta.total > 0) {
    redirect(`/posts?page=${meta.last_page}`);
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Semua post"
        action={
          <Link href="/posts/new" className="btn btn-primary">
            <Icon name="plus" />
            Tulis post
          </Link>
        }
      />

      <StatusAlert status={status} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon="grid" label="Total post" value={stats.posts_total} tone="bg-primary/10 text-primary" />
        <StatCard icon="pencil" label="Post saya" value={stats.my_posts} tone="bg-accent/15 text-success" />
        {stats.users_total !== null && (
          <StatCard icon="user" label="Pengguna" value={stats.users_total} href="/admin/users" tone="bg-warning/15 text-warning" />
        )}
      </div>

      {posts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-16 text-center">
          <p className="text-lg font-semibold">Belum ada tulisan</p>
          <Link href="/posts/new" className="btn btn-primary btn-sm">Tulis post pertama</Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
          <ul className="divide-y divide-base-300">
            {posts.map((post) => (
              <li key={post.id} className="group relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-base-200/60 sm:px-5">
                {post.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API
                  <img src={post.image.thumb_url} alt="" width={64} height={64} loading="lazy" decoding="async" className="size-14 shrink-0 rounded-xl object-cover sm:size-16" />
                ) : (
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-base-200 text-muted sm:size-16" aria-hidden="true">
                    <Icon name="image" className="size-5" />
                  </span>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="font-semibold leading-snug">
                    {/* The title link covers the whole row; the action buttons sit above it. */}
                    <Link href={`/posts/${post.id}`} className="break-words after:absolute after:inset-0 group-hover:text-primary">
                      {post.title}
                    </Link>
                  </h2>
                  {post.excerpt && <p className="line-clamp-1 break-words text-sm text-muted">{post.excerpt}</p>}
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-xs text-muted">
                    <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary" aria-hidden="true">{initials(post.author.name)}</span>
                    <span className="font-medium text-ink">{post.author.name}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
                    {post.can.update && <span className="badge badge-primary badge-soft badge-sm">Milik Anda</span>}
                  </p>
                </div>

                {(post.can.update || post.can.delete) && (
                  <div className="relative z-10 flex shrink-0 items-center gap-1">
                    {post.can.update && (
                      <Link href={`/posts/${post.id}/edit`} className="btn btn-ghost btn-sm btn-square" aria-label={`Ubah ${post.title}`} title="Ubah">
                        <Icon name="pencil" />
                      </Link>
                    )}
                    {post.can.delete && <DeletePostButton id={post.id} title={post.title} iconOnly />}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pagination meta={meta} />
    </section>
  );
}
