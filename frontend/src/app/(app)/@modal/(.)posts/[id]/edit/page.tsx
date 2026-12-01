import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { PostModal } from '@/components/PostModal';
import { PostModalForm } from '@/components/PostModalForm';
import { updatePost } from '@/lib/actions';
import { apiOrFail } from '@/lib/api';
import type { Post } from '@/lib/types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPostModal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) {
    notFound();
  }
  const { data: post } = await apiOrFail<{ data: Post }>(`/api/posts/${id}`);

  return (
    <PostModal title="Ubah post">
      {post.can.update ? (
        <PostModalForm
          action={updatePost.bind(null, post.id)}
          initial={{ title: post.title, body: post.body ?? '', images: post.images, status: post.status }}
          draftKey={`edit:${post.id}`}
          cancelHref={`/posts/${post.id}`}
        />
      ) : (
        <div role="alert" className="alert alert-warning alert-soft">
          <Icon name="alert" className="size-5" />
          <span>Anda hanya dapat mengubah post milik sendiri.</span>
        </div>
      )}
    </PostModal>
  );
}
