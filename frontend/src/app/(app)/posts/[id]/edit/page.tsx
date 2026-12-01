import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { PostForm } from '@/components/PostForm';
import { updatePost } from '@/lib/actions';
import { apiOrFail } from '@/lib/api';
import type { Post } from '@/lib/types';

export const metadata: Metadata = { title: 'Ubah post' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) {
    notFound();
  }
  const { data: post } = await apiOrFail<{ data: Post }>(`/api/posts/${id}`);

  return (
    <section className="mx-auto max-w-2xl space-y-8">
      <Link href={`/posts/${post.id}`} className="link-warta inline-flex items-center gap-1 py-1 text-sm text-muted">
        <Icon name="back" />
        Kembali ke post
      </Link>
      <PageHeader title="Ubah post" />

      {post.can.update ? (
        <div className="rounded-box border border-base-300 bg-base-100 px-5 pt-5 sm:px-7 sm:pt-7">
          <PostForm
            action={updatePost.bind(null, post.id)}
            initial={{ title: post.title, body: post.body ?? '', images: post.images, status: post.status }}
            draftKey={`edit:${post.id}`}
            cancelHref={`/posts/${post.id}`}
          />
        </div>
      ) : (
        // The API enforces this as well (403); the page only explains it.
        <div role="alert" className="alert alert-warning alert-soft">
          <Icon name="alert" className="size-5" />
          <span>Anda hanya dapat mengubah post milik sendiri.</span>
        </div>
      )}
    </section>
  );
}
