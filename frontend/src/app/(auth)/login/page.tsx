import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/LoginForm';
import { StatusAlert } from '@/components/StatusAlert';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Masuk ke Warta</h1>
        <p className="text-sm text-base-content/70">Gunakan email dan kata sandi akun Anda.</p>
      </header>
      <StatusAlert status={status} />
      <LoginForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
      <p className="text-center text-sm text-base-content/70">
        Belum punya akun?{' '}
        <Link href="/register" className="link link-primary font-medium">Daftar</Link>
      </p>
    </div>
  );
}
