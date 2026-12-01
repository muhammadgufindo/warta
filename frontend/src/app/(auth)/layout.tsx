import Link from 'next/link';
import { AuthScene } from '@/components/AuthScene';
import { Wordmark } from '@/components/Wordmark';

// A framed card on the lilac page: the animated product scene on the left, the form on the right.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:shadow">
        Lewati ke formulir
      </a>
      <div className="flex min-h-dvh bg-lilac p-0 sm:p-5 lg:p-8">
        <div className="mx-auto grid w-full max-w-[1180px] overflow-hidden bg-base-100 sm:rounded-[1.75rem] sm:shadow-[0_40px_90px_-40px_rgba(27,26,26,0.28)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <aside className="relative m-3 hidden overflow-hidden rounded-[1.25rem] bg-lilac-deep lg:block" aria-label="Foto dan ilustrasi Warta">
            <AuthScene />
          </aside>

          <main id="main-content" className="flex flex-col px-6 py-8 sm:px-12 lg:px-16 lg:py-10">
            <Link href="/login" className="w-fit rounded-field" aria-label="Warta, ke halaman masuk">
              <Wordmark />
            </Link>
            {/* Phones get the same photo as a banner, since the side panel is hidden. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- static, already-compressed WebP */}
            <img src="/images/login-workspace.webp" alt="" aria-hidden="true" width={960} height={1240} className="scene-photo mt-6 h-36 w-full rounded-2xl object-cover object-[70%_25%] lg:hidden" />
            <div className="flex flex-1 items-center py-8 lg:py-10">
              <div className="mx-auto w-full max-w-sm">{children}</div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
