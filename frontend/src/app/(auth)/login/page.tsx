import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/LoginForm';
import { StatusAlert } from '@/components/StatusAlert';

export const metadata: Metadata = {
  title: 'Masuk',
  description: 'Masuk ke Warta untuk menulis, mengubah, dan mengelola post Anda. Akun baru cukup memverifikasi email untuk mulai menulis.',
  alternates: { canonical: '/login' },
  robots: { index: true, follow: true },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-3xl font-bold leading-tight tracking-tight lg:text-[2.5rem]">Selamat datang kembali</h1>
        <p className="text-sm leading-relaxed text-muted">Warta adalah ruang tulis bersama: tulis dengan editor teks kaya, simpan draf, lalu terbitkan post bergambar.</p>
      </header>
      <StatusAlert status={status} />
      <LoginForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="text-center text-sm text-muted">
        Belum punya akun?{' '}
        <Link href="/register" className="link-warta group inline-flex items-center gap-1 py-1 font-medium text-primary">
          Daftar sekarang
          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none">→</span>
        </Link>
      </p>
    </div>
  );
}
