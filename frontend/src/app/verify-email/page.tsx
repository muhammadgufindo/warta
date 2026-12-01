import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Wordmark } from '@/components/Wordmark';
import { api } from '@/lib/api';

export const metadata: Metadata = { title: 'Verifikasi email' };

// Opened from the email link. The token is single-use and checked by the API.
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const result = token && /^[A-Za-z0-9_-]{43}$/.test(token)
    ? await api<{ data: { status: string } }>('/api/email/verify', { method: 'POST', auth: false, body: { token } })
    : null;
  const verified = result?.ok === true;
  const active = verified && result.body.data.status === 'active';

  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--color-paper)] px-4">
      <div className="animate-rise w-full max-w-md space-y-5 rounded-box border border-base-300 bg-base-100 p-6 text-center sm:p-8">
        <div className="text-primary">
          <Wordmark className="text-5xl" />
        </div>
        <div className={`mx-auto grid size-12 place-items-center rounded-full ${verified ? 'bg-success/15 text-success' : 'bg-error/15 text-error'}`}>
          <Icon name={verified ? 'check' : 'alert'} className="size-6" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-4xl leading-none">{verified ? 'Email terverifikasi' : 'Verifikasi gagal'}</h1>
          <p className="text-sm text-muted">
            {verified
              ? active
                ? 'Akun Anda sudah aktif. Silakan masuk.'
                : 'Terima kasih! Admin akan meninjau akun Anda. Kami akan mengirim email saat akun disetujui.'
              : result && !result.ok && result.status === 429
                ? 'Terlalu banyak percobaan. Tunggu sebentar lalu buka tautan lagi.'
                : 'Tautan verifikasi tidak valid atau sudah kedaluwarsa. Masuk untuk meminta tautan baru.'}
          </p>
        </div>
        <Link href={verified ? '/login?status=verified' : '/login'} className="btn btn-primary w-full">Ke halaman masuk</Link>
      </div>
    </main>
  );
}
