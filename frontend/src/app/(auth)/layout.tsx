import Link from 'next/link';
import { FrontPageList } from '@/components/FrontPageList';
import { Wordmark } from '@/components/Wordmark';
import { editionLine } from '@/lib/format';

export const dynamic = 'force-dynamic';

// Split screen: a newspaper front page on the left, the form on the right.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const edition = editionLine();

  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:shadow">
        Lewati ke formulir
      </a>
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <aside className="relative flex flex-col overflow-hidden bg-[#0b3f49] px-5 pb-6 pt-5 text-[#eef4f2] sm:px-10 lg:px-14 lg:py-12" aria-label="Tentang Warta">
          <div className="flex items-center justify-between gap-4 border-b border-white/20 pb-3 font-mono text-[11px] text-white/75 sm:text-xs">
            <span>{edition}</span>
            <span className="hidden sm:inline">Ruang tulis bersama</span>
          </div>

          <div className="pt-4 lg:pt-12">
            <Link href="/login" aria-label="Warta, ke halaman masuk" className="rule-hover inline-block focus-visible:outline-[#f7f8f6] focus-visible:outline-offset-4">
              <Wordmark className="text-[3.5rem] sm:text-7xl lg:text-[8.5rem]" />
            </Link>
            <p className="mt-2 max-w-md font-serif text-lg italic leading-snug text-white/85 lg:mt-5 lg:text-3xl">
              Tulis, bagikan, dan kelola tulisan Anda dari satu meja redaksi.
            </p>
          </div>

          <FrontPageList tone="dark" className="mt-auto hidden lg:block" />

          <p className="mt-8 hidden font-mono text-xs leading-relaxed text-white/65 lg:block">
            Email terverifikasi · Disetujui admin · Dilindungi Cloudflare Turnstile
          </p>
        </aside>

        <main id="main-content" className="flex flex-col items-center justify-start gap-10 bg-[var(--color-paper)] px-4 py-8 sm:px-8 lg:justify-center lg:py-12">
          <div className="w-full max-w-[25rem]">{children}</div>
          {/* On phones the headline index moves below the form, so the front page stays whole. */}
          <FrontPageList tone="light" className="w-full max-w-[25rem] lg:hidden" />
        </main>
      </div>
    </>
  );
}
