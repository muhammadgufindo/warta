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

export default async function PostPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { status } = await searchParams;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }
  const { data: post } = await apiOrFail<{ data: Post }>(`/api/posts/${id}`);
  const edited = post.updated_at !== post.created_at;

  return (
    <article className="space-y-6">
      <Link href="/posts" className="btn btn-ghost btn-sm -ml-3">
        <Icon name="back" />
        Semua post
      </Link>

      <StatusAlert status={status} />

      <header className="space-y-3">
        <h1 className="break-words text-2xl font-semibold leading-tight tracking-tight md:text-3xl">{post.title}</h1>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-base-content/70">
          <span className="font-medium text-base-content">{post.author.name}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
          {edited && <span className="text-base-content/50">(diubah {formatDate(post.updated_at)})</span>}
        </div>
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

      <div className="whitespace-pre-line break-words rounded-box border border-base-300 bg-base-100 p-5 leading-relaxed sm:p-6">{post.body}</div>
    </article>
  );
}
