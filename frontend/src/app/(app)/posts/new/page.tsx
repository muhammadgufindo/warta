import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { PostForm } from '@/components/PostForm';
import { createPost } from '@/lib/actions';

export const metadata: Metadata = { title: 'Tulis post' };

export default function NewPostPage() {
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <Link href="/posts" className="btn btn-ghost btn-sm -ml-3">
          <Icon name="back" />
          Semua post
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Tulis post</h1>
      </header>
      <div className="rounded-box border border-base-300 bg-base-100 p-4 sm:p-6">
        <PostForm action={createPost} submitLabel="Terbitkan" cancelHref="/posts" />
      </div>
    </section>
  );
}
