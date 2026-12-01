'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Icon } from '@/components/Icon';

// Errors inside the app keep the sidebar, so the rest of Warta stays one click away.
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="grid min-h-[70dvh] place-items-center">
      <div className="w-full max-w-md rounded-box border border-base-300 bg-base-100 p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-error/10 text-error">
          <Icon name="alert" className="size-6" />
        </span>
        <h1 className="mt-5 text-xl font-bold">Terjadi kesalahan</h1>
        <p className="mt-2 text-sm text-muted">Halaman ini gagal dimuat. Data Anda aman; coba lagi sebentar lagi.</p>
        {error.digest && <p className="mt-3 font-mono text-xs text-muted">Kode referensi: {error.digest}</p>}
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <button type="button" className="btn btn-primary" onClick={reset}>Coba lagi</button>
          <Link href="/dashboard" className="btn btn-ghost border-base-300">Ke dashboard</Link>
        </div>
      </div>
    </section>
  );
}
