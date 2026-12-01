import { Logo } from '@/components/Logo';

// Split screen in the Gazpro login pattern: a visual panel and a form panel.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section aria-label="Tentang Warta" className="relative hidden overflow-hidden bg-primary p-10 text-primary-content lg:flex lg:flex-col lg:justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative inline SVG asset */}
        <img src="/visuals/auth-pattern.svg" alt="" aria-hidden="true" className="absolute inset-0 size-full object-cover" />
        <div className="relative flex items-center gap-2">
          <Logo />
          <span className="text-lg font-semibold">Warta</span>
        </div>
        <div className="relative max-w-md space-y-3">
          <p className="text-sm opacity-80">Ruang tulis bersama</p>
          <h2 className="text-3xl font-semibold leading-tight">Tulis, bagikan, dan kelola post Anda di satu tempat.</h2>
          <p className="text-sm opacity-80">Setiap post hanya dapat diubah dan dihapus oleh penulisnya.</p>
        </div>
        <p className="relative text-xs opacity-70">Warta · Technical test 2026</p>
      </section>

      <section className="flex flex-col bg-base-100 px-4 py-8 sm:px-8">
        <div className="flex items-center gap-2 text-primary lg:hidden">
          <Logo className="size-7" />
          <span className="font-semibold">Warta</span>
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </section>
    </main>
  );
}
