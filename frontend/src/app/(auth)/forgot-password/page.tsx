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
    <div className="space-y-7">
      <header className="space-y-2">
        <h1 className="font-serif text-[2.75rem] leading-none tracking-tight">Lupa kata sandi</h1>
        <p className="text-[15px] text-muted">Kami kirim tautan untuk membuat kata sandi baru.</p>
      </header>
      <ForgotPasswordForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="border-t border-base-300 pt-5 text-sm text-muted">
        Ingat kata sandi?{' '}
        <Link href="/login" className="link-warta inline-block py-1 font-medium text-primary">Masuk</Link>
      </p>
    </div>
  );
}
