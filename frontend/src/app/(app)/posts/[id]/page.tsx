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
  const words = (post.body ?? '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link href="/posts" className="link-warta inline-flex items-center gap-1 py-1 text-sm text-muted">
        <Icon name="back" />
        Semua post
      </Link>

      <StatusAlert status={status} />

      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
        <header className="space-y-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary" aria-hidden="true">
              {post.author.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
            </span>
            <span>
              <span className="block font-semibold text-ink">{post.author.name}</span>
              <span className="block text-xs">
                <time dateTime={post.created_at}>{formatDate(post.created_at)}</time> · {minutes} menit baca{edited && ` · diubah ${formatDate(post.updated_at)}`}
              </span>
            </span>
            {(post.can.update || post.can.delete) && (
              <span className="ml-auto flex gap-1">
                {post.can.update && (
                  <Link href={`/posts/${post.id}/edit`} className="btn btn-sm">
                    <Icon name="pencil" />
                    Ubah
                  </Link>
                )}
                {post.can.delete && <DeletePostButton id={post.id} title={post.title} compact />}
              </span>
            )}
          </div>
          <h1 className="break-words text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{post.title}</h1>
        </header>

        {post.image && (
          <figure className="border-y border-base-300 bg-base-200">
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP already compressed by the API */}
            <img src={post.image.url} alt={`Gambar untuk ${post.title}`} decoding="async" className="max-h-[32rem] w-full object-contain" />
          </figure>
        )}

        {/* The body is HTML rebuilt by the API with a strict allowlist (App\\Support\\PostBody). */}
        <div className="prose-warta p-6 sm:p-8" dangerouslySetInnerHTML={{ __html: post.body ?? '' }} />
      </div>
    </article>
  );
}
