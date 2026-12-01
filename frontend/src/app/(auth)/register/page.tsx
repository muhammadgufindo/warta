import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/RegisterForm';

export const metadata: Metadata = {
  title: 'Daftar',
  description: 'Buat akun Warta: verifikasi email Anda, tunggu persetujuan admin, lalu mulai menulis dan mengelola post sendiri.',
  alternates: { canonical: '/register' },
  openGraph: { title: 'Daftar di Warta', url: '/register' },
};

export default function RegisterPage() {
  return (
    <div className="space-y-7">
      <header className="space-y-2">
        <h1 className="font-serif text-[2.75rem] leading-none tracking-tight">Buat akun baru</h1>
        <p className="text-[15px] text-muted">Setelah mendaftar, verifikasi email Anda. Admin akan menyetujui akun sebelum Anda dapat masuk.</p>
      </header>
      <RegisterForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="border-t border-base-300 pt-5 text-sm text-muted">
        Sudah punya akun?{' '}
        <Link href="/login" className="link-warta inline-block py-1 font-medium text-primary">Masuk</Link>
      </p>
    </div>
  );
}
