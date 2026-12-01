import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Kata sandi baru',
  robots: { index: false, follow: false },
};

// Opened from the email link. The token is checked (and consumed) by the API on submit.
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const valid = Boolean(token && /^[A-Za-z0-9_-]{43}$/.test(token));

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-3xl font-bold leading-tight tracking-tight lg:text-[2.5rem]">Kata sandi baru</h1>
      </header>
      {valid && token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="space-y-4">
          <div role="alert" className="alert alert-error alert-soft">
            <span>Tautan tidak valid. Minta tautan baru dari halaman lupa kata sandi.</span>
          </div>
          <Link href="/forgot-password" className="btn btn-primary w-full">Minta tautan baru</Link>
        </div>
      )}
    </div>
  );
}
