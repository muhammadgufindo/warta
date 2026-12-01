import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusCard } from '@/components/StatusCard';
import { getToken } from '@/lib/session';

export const metadata: Metadata = { title: 'Halaman tidak ditemukan' };

export default async function NotFound() {
  // Guests go to the sign-in page, so the button says so.
  const signedIn = Boolean(await getToken());

  return (
    <StatusCard
      tone="info"
      title="Halaman tidak ditemukan"
      action={
        <Link href={signedIn ? '/dashboard' : '/login'} className="btn btn-primary btn-lg w-full">
          {signedIn ? 'Ke dashboard' : 'Ke halaman masuk'}
        </Link>
      }
    >
      Alamat yang Anda buka tidak ada atau sudah dipindahkan.
    </StatusCard>
  );
}
