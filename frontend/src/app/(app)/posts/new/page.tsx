import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { PostForm } from '@/components/PostForm';
import { createPost } from '@/lib/actions';

export const metadata: Metadata = { title: 'Tulis post' };

export default function NewPostPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-8">
      <Link href="/posts" className="link-warta inline-flex items-center gap-1 py-1 text-sm text-muted">
        <Icon name="back" />
        Semua post
      </Link>
      <PageHeader title="Tulis post" />
      <div className="rounded-box border border-base-300 bg-base-100 px-5 pt-5 sm:px-7 sm:pt-7">
        <PostForm action={createPost} draftKey="new" cancelHref="/posts" />
      </div>
    </section>
  );
}
