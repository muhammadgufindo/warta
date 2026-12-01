import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/RegisterForm';

export const metadata: Metadata = {
  title: 'Daftar',
  description: 'Buat akun Warta: verifikasi email Anda lewat tautan yang kami kirim, lalu langsung mulai menulis dan mengelola post sendiri.',
  alternates: { canonical: '/register' },
  robots: { index: true, follow: true },
};

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-3xl font-bold leading-tight tracking-tight lg:text-[2.5rem]">Buat akun baru</h1>
        <p className="text-sm text-muted">Kami kirim tautan verifikasi; klik untuk langsung masuk.</p>
      </header>
      <RegisterForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="text-center text-sm text-muted">
        Sudah punya akun?{' '}
        <Link href="/login" className="link-warta group inline-flex items-center gap-1 py-1 font-medium text-primary">
          Masuk
          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none">→</span>
        </Link>
      </p>
    </div>
  );
}
