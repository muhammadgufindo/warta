import Link from 'next/link';
import { Icon } from '@/components/Icon';

export default function PostNotFound() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-14 text-center">
      <Icon name="alert" className="size-8 text-base-content/40" />
      <h1 className="text-xl font-semibold">Post tidak ditemukan</h1>
      <p className="max-w-xs text-sm text-base-content/70">Post mungkin sudah dihapus atau alamatnya salah.</p>
      <Link href="/posts" className="btn btn-primary btn-sm">Ke daftar post</Link>
    </div>
  );
}
