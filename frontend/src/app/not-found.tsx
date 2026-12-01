import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-sm space-y-3 text-center">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">Halaman tidak ditemukan</h1>
        <p className="text-sm text-base-content/70">Alamat yang Anda buka tidak tersedia.</p>
        <Link href="/posts" className="btn btn-primary btn-sm">Ke daftar post</Link>
      </div>
    </main>
  );
}
