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
      <PageHeader kicker="Naskah baru" title="Tulis post" />
      <div className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-7">
        <PostForm action={createPost} submitLabel="Terbitkan" cancelHref="/posts" />
      </div>
    </section>
  );
}
