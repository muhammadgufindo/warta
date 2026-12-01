import type { Metadata } from 'next';
import Link from 'next/link';
import { Wordmark } from '@/components/Wordmark';

export const metadata: Metadata = { title: 'Halaman tidak ditemukan' };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--color-paper)] px-4">
      <div className="animate-rise w-full max-w-lg space-y-6 text-center">
        <Link href="/" className="rule-hover inline-block text-primary" aria-label="Warta, ke beranda">
          <Wordmark className="text-5xl" />
        </Link>
        <div className="border-y border-base-300 py-8">
          <p className="font-mono text-xs text-muted">Kesalahan 404</p>
          <h1 className="mt-3 font-serif text-5xl leading-none sm:text-6xl">Halaman ini tidak terbit</h1>
          <p className="mx-auto mt-4 max-w-sm text-muted">Alamat yang Anda buka tidak ada atau sudah dipindahkan.</p>
        </div>
        <Link href="/posts" className="btn btn-primary">Ke daftar post</Link>
      </div>
    </main>
  );
}
