import Link from 'next/link';

export default function PostNotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-box border border-base-300 bg-base-100 px-6 py-14 text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="text-2xl font-bold">Post tidak ditemukan</h1>
      <p className="text-muted">Post mungkin sudah dihapus atau alamatnya salah.</p>
      <Link href="/posts" className="btn btn-primary">Ke daftar post</Link>
    </div>
  );
}
