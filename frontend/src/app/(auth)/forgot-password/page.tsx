import type { Metadata } from 'next';
import Link from 'next/link';
import { ForgotPasswordForm } from '@/components/ForgotPasswordForm';

export const metadata: Metadata = {
  title: 'Lupa kata sandi',
  description: 'Minta tautan untuk membuat kata sandi baru akun Warta Anda. Tautan berlaku 60 menit dan hanya bisa dipakai sekali.',
  alternates: { canonical: '/forgot-password' },
};

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-3xl font-bold leading-tight tracking-tight lg:text-[2.5rem]">Lupa kata sandi</h1>
        <p className="text-sm text-muted">Kami kirim tautan untuk membuat kata sandi baru.</p>
      </header>
      <ForgotPasswordForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="text-center text-sm text-muted">
        Ingat kata sandi?{' '}
        <Link href="/login" className="link-warta inline-block py-1 font-medium text-primary">Masuk</Link>
      </p>
    </div>
  );
}
