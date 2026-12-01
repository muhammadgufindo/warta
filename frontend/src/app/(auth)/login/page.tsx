import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/LoginForm';
import { StatusAlert } from '@/components/StatusAlert';

export const metadata: Metadata = {
  title: 'Masuk',
  description: 'Masuk ke Warta untuk menulis, mengubah, dan mengelola post Anda. Akun baru perlu verifikasi email dan persetujuan admin.',
  alternates: { canonical: '/login' },
  robots: { index: true, follow: true },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;

  return (
    <div className="space-y-7">
      <header className="space-y-2">
        <h1 className="font-serif text-[2.75rem] leading-none tracking-tight">Selamat datang kembali</h1>
        <p className="text-[15px] text-muted">Masuk dengan email dan kata sandi akun Warta Anda.</p>
      </header>
      <StatusAlert status={status} />
      <LoginForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="border-t border-base-300 pt-5 text-sm text-muted">
        Belum punya akun?{' '}
        <Link href="/register" className="link-warta group inline-flex items-center gap-1 py-1 font-medium text-primary">
          Daftar sekarang
          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none">→</span>
        </Link>
      </p>
    </div>
  );
}
