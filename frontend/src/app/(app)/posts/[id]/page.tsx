import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeletePostButton } from '@/components/DeletePostButton';
import { Icon } from '@/components/Icon';
import { StatusAlert } from '@/components/StatusAlert';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Post } from '@/lib/types';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> };

export const metadata: Metadata = { title: 'Detail post' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PostPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { status } = await searchParams;
  if (!UUID.test(id)) {
    notFound();
  }
  const { data: post } = await apiOrFail<{ data: Post }>(`/api/posts/${id}`);
  const edited = post.updated_at !== post.created_at;
  const minutes = Math.max(1, Math.round((post.body ?? '').split(/\s+/).length / 200));

  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <Link href="/posts" className="link-warta inline-flex items-center gap-1 py-1 text-sm text-muted">
        <Icon name="back" />
        Semua post
      </Link>

      <StatusAlert status={status} />

      <header className="space-y-4 border-b border-base-300 pb-6">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted">
          <span>{post.author.name}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
          <span aria-hidden="true">·</span>
          <span>{minutes} menit baca</span>
          {edited && <span>(diubah {formatDate(post.updated_at)})</span>}
        </p>
        <h1 className="break-words font-serif text-[2.75rem] leading-[1.05] tracking-tight sm:text-6xl">{post.title}</h1>
        {(post.can.update || post.can.delete) && (
          <div className="flex flex-wrap gap-2">
            {post.can.update && (
              <Link href={`/posts/${post.id}/edit`} className="btn btn-sm">
                <Icon name="pencil" />
                Ubah
              </Link>
            )}
            {post.can.delete && <DeletePostButton id={post.id} title={post.title} compact />}
          </div>
        )}
      </header>

      {post.image && (
        <figure className="overflow-hidden rounded-box border border-base-300 bg-base-200">
          {/* eslint-disable-next-line @next/next/no-img-element -- WebP already compressed by the API */}
          <img src={post.image.url} alt={`Gambar untuk ${post.title}`} decoding="async" className="max-h-[32rem] w-full object-contain" />
        </figure>
      )}

      <div className="whitespace-pre-line break-words text-[17px] leading-8 text-ink">{post.body}</div>
    </article>
  );
}
