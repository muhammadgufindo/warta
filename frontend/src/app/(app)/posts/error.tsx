'use client';

import { Icon } from '@/components/Icon';

export default function PostsError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="alert alert-error alert-soft flex-col items-start gap-3 sm:flex-row sm:items-center">
      <Icon name="alert" className="size-5" />
      <div className="flex-1">
        <h2 className="font-semibold">Gagal memuat data</h2>
        <p className="text-sm">{error.message || 'Terjadi kesalahan. Coba lagi sebentar.'}</p>
      </div>
      <button type="button" className="btn btn-sm" onClick={reset}>Coba lagi</button>
    </div>
  );
}
