import type { Metadata } from 'next';
import { VerifyEmail } from '@/components/VerifyEmail';

export const metadata: Metadata = { title: 'Verifikasi email' };

// Opened from the email link; verification and sign-in happen once the page is running.
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <VerifyEmail token={token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null} />;
}
