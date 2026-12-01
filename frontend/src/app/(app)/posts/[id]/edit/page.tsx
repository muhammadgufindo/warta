import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { PostForm } from '@/components/PostForm';
import { updatePost } from '@/lib/actions';
import { apiOrFail } from '@/lib/api';
import type { Post } from '@/lib/types';

export const metadata: Metadata = { title: 'Ubah post' };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }
  const { data: post } = await apiOrFail<{ data: Post }>(`/api/posts/${id}`);

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <Link href={`/posts/${post.id}`} className="btn btn-ghost btn-sm -ml-3">
          <Icon name="back" />
          Kembali ke post
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Ubah post</h1>
      </header>

      {post.can.update ? (
        <div className="rounded-box border border-base-300 bg-base-100 p-4 sm:p-6">
          <PostForm
            action={updatePost.bind(null, post.id)}
            initial={{ title: post.title, body: post.body ?? '', imageUrl: post.image?.url }}
            submitLabel="Simpan perubahan"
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
