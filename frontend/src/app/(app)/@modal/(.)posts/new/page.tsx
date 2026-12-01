import { PostModal } from '@/components/PostModal';
import { PostModalForm } from '@/components/PostModalForm';
import { createPost } from '@/lib/actions';

export default function NewPostModal() {
  return (
    <PostModal title="Tulis post">
      <PostModalForm action={createPost} draftKey="new" cancelHref="/posts" />
    </PostModal>
  );
}
