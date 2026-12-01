'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { verifyEmail } from '@/lib/actions';
import { StatusCard } from './StatusCard';

/**
 * Verifies the token after the page has loaded (link scanners fetch the page but do not run
 * it, so they cannot use up the single-use token). On success the server action signs the
 * user in and redirects to the dashboard.
 */
export function VerifyEmail({ token }: { token: string | null }) {
  const [error, setError] = useState<string | null>(token ? null : 'Tautan verifikasi tidak valid atau sudah kedaluwarsa. Masuk untuk meminta tautan baru.');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    verifyEmail(token).then((state) => {
      // A redirect never resolves here; anything returned is an error.
      if (state?.message) setError(state.message);
    });
  }, [token]);

  if (error) {
    return (
      <StatusCard tone="error" title="Verifikasi gagal" action={<Link href="/login" className="btn btn-primary btn-lg w-full">Ke halaman masuk</Link>}>
        {error}
      </StatusCard>
    );
  }

  return (
    <StatusCard tone="success" title="Memverifikasi email…" action={<span className="loading loading-dots loading-lg text-primary" aria-label="Memproses" />}>
      Sebentar, Anda akan langsung masuk ke Warta.
    </StatusCard>
  );
}
