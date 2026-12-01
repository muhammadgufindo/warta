import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusCard } from '@/components/StatusCard';

export const metadata: Metadata = { title: 'Halaman tidak ditemukan' };

export default function NotFound() {
  return (
    <StatusCard tone="info" title="Halaman tidak ditemukan" action={<Link href="/dashboard" className="btn btn-primary btn-lg w-full">Ke dashboard</Link>}>
      Alamat yang Anda buka tidak ada atau sudah dipindahkan.
    </StatusCard>
  );
}
