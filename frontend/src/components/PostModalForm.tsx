'use client';

import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';
import { PostForm } from './PostForm';

// PostForm inside the modal: Cancel closes the modal instead of following a link.
export function PostModalForm(props: Omit<ComponentProps<typeof PostForm>, 'onCancel'>) {
  const router = useRouter();
  return <PostForm {...props} onCancel={() => router.back()} />;
}
