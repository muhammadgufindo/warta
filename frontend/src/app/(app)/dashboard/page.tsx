import type { Metadata } from 'next';
import Link from 'next/link';
import { DashboardOverview } from '@/components/DashboardOverview';
import { Icon } from '@/components/Icon';
import { StatusAlert } from '@/components/StatusAlert';
import { Avatar, PageTitle } from '@/components/TableBits';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { getMe, getStats } from '@/lib/me';
import type { PaginationMeta, Post } from '@/lib/types';

export const metadata: Metadata = { title: 'Dashboard' };

type List = { data: Post[]; meta: PaginationMeta };

function Thumb({ post }: { post: Post }) {
  return post.image ? (
    // eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API
    <img src={post.image.thumb_url} alt="" width={44} height={44} loading="lazy" decoding="async" className="size-11 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-base-200 text-muted" aria-hidden="true">
      <Icon name="image" className="size-4" />
    </span>
  );
}

function Panel({ title, href, linkLabel, children }: { title: string; href: string; linkLabel: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col rounded-box border border-base-300 bg-base-100" aria-label={title}>
      <div className="flex items-center justify-between border-b border-base-300 px-5 py-4">
        <h2 className="font-bold">{title}</h2>
        <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          {linkLabel}
          <Icon name="next" className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, me, stats, latest, drafts] = await Promise.all([
    searchParams,
    getMe(),
    getStats(),
    apiOrFail<List>('/api/posts?page=1'),
    apiOrFail<List>('/api/posts?drafts=1'),
  ]);

  return (
    <section className="space-y-6">
      <PageTitle
        title="Dashboard"
        subtitle={`Halo, ${me.name.split(' ')[0]}.`}
        action={
          <Link href="/posts/new" scroll={false} className="btn btn-primary lg:hidden">
            <Icon name="plus" />
            Tulis post
          </Link>
        }
      />
      <StatusAlert status={status} />
      <DashboardOverview stats={stats} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Post terbaru" href="/posts" linkLabel="Semua post">
          {latest.data.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-muted">Belum ada post.</p>
          ) : (
            <ul className="divide-y divide-base-300">
              {latest.data.slice(0, 5).map((post) => (
                <li key={post.id}>
                  <Link href={`/posts/${post.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-base-200/60">
                    <Thumb post={post} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{post.title}</span>
                      <span className="block truncate text-xs text-muted">{post.excerpt}</span>
                    </span>
                    <span className="hidden items-center gap-2 sm:flex">
                      <Avatar name={post.author.name} />
                      <span className="w-28 text-xs text-muted">
                        <span className="block truncate font-medium text-ink">{post.author.name}</span>
                        {formatDate(post.created_at)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Draf saya" href="/posts?drafts=1" linkLabel="Semua draf">
          {drafts.data.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-10 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon name="pencil" className="size-5" />
              </span>
              <p className="text-sm text-muted">Belum ada draf.</p>
            </div>
          ) : (
            <ul className="divide-y divide-base-300">
              {drafts.data.slice(0, 5).map((post) => (
                <li key={post.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <Link href={`/posts/${post.id}`} className="block truncate font-semibold hover:text-primary">{post.title}</Link>
                    <span className="block text-xs text-muted">Diubah {formatDate(post.updated_at)}</span>
                  </span>
                  <Link href={`/posts/${post.id}/edit`} scroll={false} className="btn btn-sm btn-ghost border-base-300">Lanjutkan</Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </section>
  );
}
