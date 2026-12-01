'use client';

import './globals.css';

// Last resort when the root layout itself fails: it renders its own <html>.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id" data-theme="warta" data-palette="safarana">
      <body className="grid min-h-dvh place-items-center bg-lilac px-4 font-sans text-ink">
        <main className="w-full max-w-md rounded-box border border-base-300 bg-base-100 p-8 text-center">
          <h1 className="text-xl font-bold">Warta sedang bermasalah</h1>
          <p className="mt-2 text-sm text-muted">Terjadi kesalahan yang tidak terduga. Coba lagi sebentar lagi.</p>
          {error.digest && <p className="mt-3 font-mono text-xs text-muted">Kode referensi: {error.digest}</p>}
          <button type="button" className="btn btn-primary mt-6 w-full" onClick={reset}>Coba lagi</button>
        </main>
      </body>
    </html>
  );
}
