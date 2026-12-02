import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeletePostButton } from '@/components/DeletePostButton';
import { Icon } from '@/components/Icon';
import { PostGallery } from '@/components/PostGallery';
import { StatusAlert } from '@/components/StatusAlert';
import { initials } from '@/components/TableBits';
import { api, apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Post } from '@/lib/types';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The tab shows the post's title. The same GET is memoized, so the page does not fetch it twice.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = UUID.test(id) ? await api<{ data: Post }>(`/api/posts/${id}`) : null;
  return { title: result?.ok ? result.body.data.title : 'Detail post' };
}
const dayFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

export default async function PostPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { status } = await searchParams;
  if (!UUID.test(id)) {
    notFound();
  }
  // The side list is a nice-to-have: if it fails, the post still renders.
  const [{ data: post }, latest] = await Promise.all([apiOrFail<{ data: Post }>(`/api/posts/${id}`), api<{ data: Post[] }>('/api/posts')]);
  const others = latest.ok ? latest.body.data.filter((other) => other.id !== post.id).slice(0, 4) : [];

  const edited = post.updated_at !== post.created_at;
  const words = (post.body ?? '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const images = post.images ?? (post.image ? [{ id: 'cover', ...post.image }] : []);
  const draft = post.status === 'draft';

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
          <Link href="/posts" className="link-warta inline-flex shrink-0 items-center gap-1 py-1">
            <Icon name="back" />
            Post
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate text-ink" aria-current="page">{post.title}</span>
        </nav>
        {(post.can.update || post.can.delete) && (
          <div className="flex gap-2">
            {post.can.delete && <DeletePostButton id={post.id} title={post.title} />}
            {post.can.update && (
              <Link href={`/posts/${post.id}/edit`} scroll={false} className="btn btn-primary">
                <Icon name="pencil" />
                {draft ? 'Lanjutkan menulis' : 'Ubah post'}
              </Link>
            )}
          </div>
        )}
      </div>

      <StatusAlert status={status} />
      {draft && (
        <div role="note" className="alert alert-warning alert-soft">
          <Icon name="lock" className="size-5" />
          <span>Ini draf. Hanya Anda yang dapat melihatnya sampai diterbitkan.</span>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <article className="animate-rise -mx-4 min-w-0 overflow-hidden border-y border-base-300 bg-base-100 sm:mx-0 sm:rounded-box sm:border-x">
          <header className="space-y-5 px-5 pb-6 pt-7 sm:px-10 sm:pt-10">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className={`badge badge-soft badge-sm ${draft ? 'badge-warning' : 'badge-primary'}`}>{draft ? 'Draf' : 'Terbit'}</span>
              <span className="text-muted">{minutes} menit baca</span>
              {images.length > 0 && <span className="text-muted">· {images.length} gambar</span>}
            </div>
            <h1 className="text-balance break-words text-3xl font-bold leading-[1.15] tracking-tight sm:text-[2.6rem]">{post.title}</h1>
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold/20 text-sm font-bold text-brand-deep" aria-hidden="true">
                {initials(post.author.name)}
              </span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">{post.author.name}</span>
                <span className="block text-muted">
                  <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
                  {edited && <> · diubah <time dateTime={post.updated_at}>{formatDate(post.updated_at)}</time></>}
                </span>
              </span>
            </div>
          </header>

          {images.length > 0 && (
            <div className="px-3 sm:px-10">
              <PostGallery images={images} title={post.title} />
            </div>
          )}

          {/* The body is HTML rebuilt by the API with a strict allowlist (App\\Support\\PostBody). */}
          <div className="prose-warta max-w-[39rem] px-5 pb-10 pt-8 sm:px-10" dangerouslySetInnerHTML={{ __html: post.body || '<p><em>Belum ada isi.</em></p>' }} />

          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-base-300 bg-base-200/40 px-5 py-5 sm:px-10">
            <p className="text-sm text-muted">
              {draft ? 'Draf' : 'Diterbitkan'} oleh <span className="font-semibold text-ink">{post.author.name}</span>
              {edited ? <> · terakhir diubah {formatDate(post.updated_at)}</> : null}
            </p>
            <div className="flex gap-2">
              <Link href="/posts" className="btn btn-ghost btn-sm">
                <Icon name="back" />
                Semua post
              </Link>
              {post.can.update && (
                <Link href={`/posts/${post.id}/edit`} scroll={false} className="btn btn-outline btn-primary btn-sm">
                  <Icon name="pencil" />
                  Ubah
                </Link>
              )}
            </div>
          </footer>
        </article>

        <aside className="space-y-4 xl:sticky xl:top-6" aria-label="Tentang post">
          <section className="rounded-box border border-base-300 bg-base-100 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Tentang post</h2>
            <dl className="mt-3 divide-y divide-base-300 text-sm">
              {[
                ['Penulis', post.author.name],
                ['Dibuat', dayFormatter.format(new Date(post.created_at))],
                ['Diperbarui', dayFormatter.format(new Date(post.updated_at))],
                ['Panjang', `${words.toLocaleString('id-ID')} kata`],
                ['Gambar', images.length ? `${images.length} gambar` : 'Tidak ada'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">{label}</dt>
                  <dd className="truncate text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {others.length > 0 && (
            <section className="rounded-box border border-base-300 bg-base-100 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Post terbaru</h2>
                <Link href="/posts" className="link-warta -my-1 py-1.5 text-xs font-semibold text-primary">Semua post</Link>
              </div>
              <ul className="mt-3 space-y-1">
                {others.map((other) => (
                  <li key={other.id}>
                    <Link href={`/posts/${other.id}`} className="group -mx-2 flex items-center gap-3 rounded-field p-2 transition-colors hover:bg-base-200">
                      {other.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API
                        <img src={other.image.thumb_url} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary" aria-hidden="true">
                          {initials(other.title)}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">{other.title}</span>
                        <span className="mt-0.5 block text-xs text-muted">{other.author.name} · {dayFormatter.format(new Date(other.created_at))}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
