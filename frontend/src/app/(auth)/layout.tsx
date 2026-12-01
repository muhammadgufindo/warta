import Link from 'next/link';
import { AuthScene, AuthSceneMobile } from '@/components/AuthScene';
import { AuthFeatures } from '@/components/AuthFeatures';
import { Wordmark } from '@/components/Wordmark';

// A framed card on the lilac page: the animated product scene on the left, the form on the right.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:shadow">
        Lewati ke formulir
      </a>
      <div className="flex min-h-dvh bg-lilac p-0 sm:p-5 lg:p-6">
        <div className="mx-auto grid w-full max-w-[1180px] overflow-hidden bg-base-100 sm:rounded-[1.75rem] sm:shadow-[0_40px_90px_-40px_rgba(27,26,26,0.28)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <aside className="relative m-3 hidden overflow-hidden rounded-[1.25rem] bg-lilac-deep lg:block" aria-label="Foto dan ilustrasi Warta">
            <AuthScene />
          </aside>

          <main id="main-content" className="flex flex-col px-6 py-8 sm:px-12 lg:px-16 lg:py-9">
            <Link href="/login" className="group w-fit rounded-field" aria-label="Warta, ke halaman masuk">
              <Wordmark />
            </Link>
            {/* Phones get the photo as a banner with the scene's card, since the side panel is hidden. */}
            <AuthSceneMobile />
            <div className="flex flex-1 items-start py-7 lg:items-center lg:py-6">
              <div className="mx-auto w-full max-w-sm">{children}</div>
            </div>
            <AuthFeatures />
          </main>
        </div>
      </div>
    </>
  );
}
