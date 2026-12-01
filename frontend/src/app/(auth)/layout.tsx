import Link from 'next/link';
import { Wordmark } from '@/components/Wordmark';
import { editionLine } from '@/lib/format';

export const dynamic = 'force-dynamic';

const FRONT_PAGE = [
  { title: 'Menghindari N+1 query di Eloquent', meta: 'Backend · 3 menit baca' },
  { title: 'Cookie HttpOnly untuk token di browser', meta: 'Keamanan · 2 menit baca' },
  { title: 'Cache dengan versi: invalidasi tanpa SCAN', meta: 'Redis · 3 menit baca' },
];

// Split screen: a newspaper front page on the left, the form on the right.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const edition = editionLine();

  return (
    <>
      <a href="#auth-form" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:shadow">
        Lewati ke formulir
      </a>
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <aside className="relative flex flex-col overflow-hidden bg-[#0b3f49] px-6 pb-8 pt-7 text-[#eef4f2] sm:px-10 lg:px-14 lg:py-12" aria-label="Tentang Warta">
          <div className="flex items-center justify-between gap-4 border-b border-white/20 pb-3 font-mono text-[11px] text-white/75 sm:text-xs">
            <span>{edition}</span>
            <span className="hidden sm:inline">Ruang tulis bersama</span>
          </div>

          <div className="pt-5 lg:pt-12">
            <Link href="/login" aria-label="Warta, ke halaman masuk" className="inline-block">
              <Wordmark className="text-6xl sm:text-7xl lg:text-[8.5rem]" />
            </Link>
            <p className="mt-3 max-w-md font-serif text-xl italic leading-snug text-white/85 lg:mt-5 lg:text-3xl">
              Tulis, bagikan, dan kelola tulisan Anda dari satu meja redaksi.
            </p>
          </div>

          <ol className="mt-auto hidden border-t border-white/20 lg:block" aria-label="Contoh tulisan di Warta">
            {FRONT_PAGE.map((item, index) => (
              <li key={item.title} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-white/15 py-4">
                <span className="font-mono text-xs text-white/60">{String(index + 1).padStart(2, '0')}</span>
                <span>
                  <span className="block font-serif text-2xl leading-tight">{item.title}</span>
                  <span className="mt-1 block font-mono text-xs text-white/65">{item.meta}</span>
                </span>
              </li>
            ))}
          </ol>

          <p className="mt-8 hidden font-mono text-xs leading-relaxed text-white/65 lg:block">
            Email terverifikasi · Disetujui admin · Dilindungi Cloudflare Turnstile
          </p>
        </aside>

        <main id="auth-form" className="flex items-start justify-center bg-[var(--color-paper)] px-4 py-10 sm:px-8 lg:items-center lg:py-12">
          <div className="animate-rise w-full max-w-[25rem]">{children}</div>
        </main>
      </div>
    </>
  );
}
