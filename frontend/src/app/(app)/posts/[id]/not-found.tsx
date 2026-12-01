import Link from 'next/link';

export default function PostNotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <p className="font-mono text-xs text-muted">404</p>
      <h1 className="font-serif text-5xl leading-none">Post tidak ditemukan</h1>
      <p className="text-muted">Post mungkin sudah dihapus atau alamatnya salah.</p>
      <Link href="/posts" className="btn btn-primary">Ke daftar post</Link>
    </div>
  );
}
