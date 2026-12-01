import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DeletePostButton } from '@/components/DeletePostButton';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { StatusAlert } from '@/components/StatusAlert';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { PaginationMeta, Post } from '@/lib/types';

export const metadata: Metadata = { title: 'Semua post' };

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ page?: string; status?: string }> }) {
  const { page: rawPage, status } = await searchParams;
  const page = rawPage && /^[1-9]\d{0,4}$/.test(rawPage) ? Number(rawPage) : 1;
  const { data: posts, meta } = await apiOrFail<{ data: Post[]; meta: PaginationMeta }>(`/api/posts?page=${page}`);

  if (posts.length === 0 && meta.total > 0) {
    redirect(`/posts?page=${meta.last_page}`);
  }

  return (
    <section className="space-y-8">
      <PageHeader
        kicker={`${meta.total} tulisan${meta.last_page > 1 ? ` · halaman ${meta.current_page} dari ${meta.last_page}` : ''}`}
        title="Semua post"
        action={
          <Link href="/posts/new" className="btn btn-primary">
            <Icon name="plus" />
            Tulis post
          </Link>
        }
      />

      <StatusAlert status={status} />

      {posts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-16 text-center">
          <p className="font-serif text-3xl">Belum ada tulisan</p>
          <p className="max-w-xs text-sm text-muted">Jadilah yang pertama menulis. Post Anda akan tampil di sini.</p>
          <Link href="/posts/new" className="btn btn-primary btn-sm">Tulis post pertama</Link>
        </div>
      ) : (
        <ol className="divide-y divide-base-300 border-y border-base-300">
          {posts.map((post, index) => (
            <li key={post.id} className="group relative grid gap-4 px-1 py-6 transition-colors hover:bg-base-100 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:px-4">
              <span className="hidden pt-1 font-mono text-xs text-muted sm:block" aria-hidden="true">
                {String(meta.from !== null ? meta.from + index : index + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 space-y-2">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted">
                  <span>{post.author.name}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
                  {post.can.update && <span className="badge badge-primary badge-soft badge-sm font-sans">Milik Anda</span>}
                </p>
                <h2 className="font-serif text-[1.65rem] leading-tight">
                  {/* The title link covers the whole row; the action buttons sit above it. */}
                  <Link href={`/posts/${post.id}`} className="break-words decoration-1 underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                    {post.title}
                  </Link>
                </h2>
                {post.excerpt && <p className="line-clamp-2 break-words text-[15px] leading-relaxed text-muted">{post.excerpt}</p>}
                {(post.can.update || post.can.delete) && (
                  <div className="relative z-10 flex flex-wrap gap-1 pt-1 transition-opacity lg:absolute lg:bottom-3 lg:right-3 lg:rounded-field lg:bg-base-100 lg:p-1 lg:opacity-0 lg:shadow-sm lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                    {post.can.update && (
                      <Link href={`/posts/${post.id}/edit`} className="btn btn-ghost btn-sm">
                        <Icon name="pencil" />
                        Ubah
                      </Link>
                    )}
                    {post.can.delete && <DeletePostButton id={post.id} title={post.title} compact />}
                  </div>
                )}
              </div>
              {post.image && (
                // eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API
                <img src={post.image.thumb_url} alt="" width={160} height={120} loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-field border border-base-300 object-cover sm:w-40" />
              )}
            </li>
          ))}
        </ol>
      )}

      <Pagination meta={meta} />
    </section>
  );
}
