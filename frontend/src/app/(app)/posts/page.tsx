import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DeletePostButton } from '@/components/DeletePostButton';
import { Icon } from '@/components/Icon';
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
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Semua post</h1>
          <p className="text-sm text-base-content/70">
            {meta.total} post{meta.last_page > 1 ? ` · halaman ${meta.current_page} dari ${meta.last_page}` : ''}
          </p>
        </div>
        <Link href="/posts/new" className="btn btn-primary">
          <Icon name="plus" />
          Tulis post
        </Link>
      </header>

      <StatusAlert status={status} />

      {posts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-14 text-center">
          <Icon name="list" className="size-8 text-base-content/40" />
          <h2 className="font-semibold">Belum ada post</h2>
          <p className="max-w-xs text-sm text-base-content/70">Jadilah yang pertama menulis. Post Anda akan tampil di sini.</p>
          <Link href="/posts/new" className="btn btn-primary btn-sm">Tulis post pertama</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => (
            <li key={post.id} className="card border border-base-300 bg-base-100 sm:card-side">
              {post.image && (
                <figure className="aspect-video shrink-0 bg-base-200 sm:aspect-auto sm:w-44">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API */}
                  <img src={post.image.thumb_url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                </figure>
              )}
              <div className="card-body gap-2 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-base-content/60">
                  <span className="font-medium text-base-content/80">{post.author.name}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
                  {post.can.update && <span className="badge badge-primary badge-soft badge-sm">Milik Anda</span>}
                </div>
                <h2 className="card-title text-base leading-snug">
                  <Link href={`/posts/${post.id}`} className="link-hover break-words">{post.title}</Link>
                </h2>
                {post.excerpt && <p className="line-clamp-2 break-words text-sm text-base-content/75">{post.excerpt}</p>}
                <div className="card-actions items-center justify-end pt-1">
                  <Link href={`/posts/${post.id}`} className="btn btn-ghost btn-sm">Baca</Link>
                  {post.can.update && (
                    <Link href={`/posts/${post.id}/edit`} className="btn btn-ghost btn-sm">
                      <Icon name="pencil" />
                      Ubah
                    </Link>
                  )}
                  {post.can.delete && <DeletePostButton id={post.id} title={post.title} compact />}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination meta={meta} />
    </section>
  );
}
