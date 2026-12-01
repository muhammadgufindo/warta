import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/RegisterForm';

export const metadata: Metadata = { title: 'Daftar' };

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Buat akun</h1>
        <p className="text-sm text-base-content/70">Verifikasi email Anda, lalu admin akan menyetujui akun sebelum Anda dapat masuk.</p>
      </header>
      <RegisterForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="text-center text-sm text-base-content/70">
        Sudah punya akun?{' '}
        <Link href="/login" className="link link-primary font-medium">Masuk</Link>
      </p>
    </div>
  );
}
