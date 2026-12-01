import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { ListToolbar } from '@/components/ListToolbar';
import { Pagination } from '@/components/Pagination';
import { PostRowActions } from '@/components/PostRowActions';
import { StatusAlert } from '@/components/StatusAlert';
import { Avatar, EmptyRow, PageTitle } from '@/components/TableBits';
import { apiOrFail } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { PaginationMeta, Post } from '@/lib/types';

export const metadata: Metadata = { title: 'Post' };

type Search = { page?: string; status?: string; q?: string; mine?: string; drafts?: string; has_image?: string; sort?: string };

async function PostsTable({ params }: { params: Search }) {
  const page = params.page && /^[1-9]\d{0,4}$/.test(params.page) ? Number(params.page) : 1;
  const query = new URLSearchParams({ page: String(page) });
  if (params.q) query.set('q', params.q.slice(0, 100));
  if (params.mine === '1') query.set('mine', '1');
  if (params.drafts === '1') query.set('drafts', '1');
  if (params.has_image === '1' || params.has_image === '0') query.set('has_image', params.has_image);
  if (params.sort === 'oldest' || params.sort === 'title') query.set('sort', params.sort);

  const { data: posts, meta } = await apiOrFail<{ data: Post[]; meta: PaginationMeta }>(`/api/posts?${query.toString()}`);
  if (posts.length === 0 && meta.total > 0) {
    query.set('page', String(meta.last_page));
    redirect(`/posts?${query.toString()}`);
  }
  query.delete('page');

  return (
    <>
      <ListToolbar
        placeholder="Cari judul atau isi post"
        filters={[
          { name: 'drafts', label: 'Status', options: [['', 'Terbit'], ['1', 'Draf saya']] },
          { name: 'mine', label: 'Penulis', options: [['', 'Semua penulis'], ['1', 'Milik saya']] },
          { name: 'has_image', label: 'Gambar', options: [['', 'Semua post'], ['1', 'Dengan gambar'], ['0', 'Tanpa gambar']] },
          { name: 'sort', label: 'Urutkan', options: [['', 'Terbaru'], ['oldest', 'Terlama'], ['title', 'Judul A–Z']] },
        ]}
      />
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr className="bg-base-200/60">
              <th>Post</th>
              <th className="hidden md:table-cell">Penulis</th>
              <th className="hidden lg:table-cell">Tanggal</th>
              <th className="w-px text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {posts.length === 0 ? (
              <EmptyRow colSpan={4} text={params.drafts === '1' && !params.q ? 'Belum ada draf.' : params.q || params.mine || params.has_image ? 'Tidak ada post yang cocok dengan filter.' : 'Belum ada post.'} />
            ) : (
              posts.map((post) => (
                <tr key={post.id} className="hover:bg-base-200/50">
                  <td className="min-w-64">
                    <div className="flex items-center gap-3">
                      {post.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API
                        <img src={post.image.thumb_url} alt="" width={48} height={48} loading="lazy" decoding="async" className="size-12 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-base-200 text-muted" aria-hidden="true">
                          <Icon name="image" className="size-4" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <Link href={`/posts/${post.id}`} className="font-semibold hover:text-primary">
                          {post.title}
                        </Link>
                        {post.status === 'draft' && <span className="badge badge-warning badge-soft badge-sm ml-2 align-middle">Draf</span>}
                        {post.excerpt && <p className="line-clamp-1 max-w-xl text-xs text-muted">{post.excerpt}</p>}
                        <p className="mt-0.5 text-xs text-muted md:hidden">{post.author.name} · {formatDate(post.created_at)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden whitespace-nowrap md:table-cell">
                    <span className="flex items-center gap-2">
                      <Avatar name={post.author.name} />
                      <span className="text-sm font-medium">{post.author.name}</span>
                      {post.can.update && <span className="badge badge-primary badge-soft badge-sm">Anda</span>}
                    </span>
                  </td>
                  <td className="hidden whitespace-nowrap text-sm text-muted lg:table-cell">{formatDate(post.created_at)}</td>
                  <td className="text-right">
                    <PostRowActions id={post.id} title={post.title} canUpdate={post.can.update} canDelete={post.can.delete} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-base-300 p-3">
        <Pagination meta={meta} query={query.toString()} />
      </div>
    </>
  );
}

export default async function PostsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;

  return (
    <section className="space-y-6">
      <PageTitle
        title="Post"
        subtitle="Semua tulisan yang sudah terbit, plus draf Anda."
        action={
          <Link href="/posts/new" scroll={false} className="btn btn-primary lg:hidden">
            <Icon name="plus" />
            Tulis post
          </Link>
        }
      />
      <StatusAlert status={params.status} />
      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
        <PostsTable params={params} />
      </div>
    </section>
  );
}
