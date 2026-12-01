'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { StatusCard } from '@/components/StatusCard';

// Unexpected errors outside the app shell (sign-in pages, verification, etc.).
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusCard
      tone="error"
      title="Terjadi kesalahan"
      action={
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" className="btn btn-primary btn-lg" onClick={reset}>Coba lagi</button>
          <Link href="/dashboard" className="btn btn-ghost btn-lg border-base-300">Ke dashboard</Link>
        </div>
      }
    >
      Halaman ini gagal dimuat. Coba lagi sebentar lagi.
      {error.digest && <span className="mt-1 block font-mono text-xs opacity-80">Kode referensi: {error.digest}</span>}
    </StatusCard>
  );
}
