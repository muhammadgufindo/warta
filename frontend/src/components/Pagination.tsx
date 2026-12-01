import Link from 'next/link';
import type { PaginationMeta } from '@/lib/types';
import { Icon } from './Icon';

// Current page ±1 plus the first and last page, with gaps shown as an ellipsis.
function pages(current: number, last: number): (number | 'gap')[] {
  const wanted = new Set([1, last, current - 1, current, current + 1].filter((page) => page >= 1 && page <= last));
  const sorted = [...wanted].sort((a, b) => a - b);
  const result: (number | 'gap')[] = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) result.push('gap');
    result.push(page);
  });
  return result;
}

export function Pagination({ meta }: { meta: PaginationMeta }) {
  if (meta.last_page <= 1) {
    return null;
  }
  const href = (page: number) => `/posts?page=${page}`;
  const current = meta.current_page;

  return (
    <nav aria-label="Navigasi halaman" className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
      <p className="text-sm text-base-content/70">
        Menampilkan {meta.from}–{meta.to} dari {meta.total} post
      </p>
      <div className="join">
        {current > 1 ? (
          <Link href={href(current - 1)} className="join-item btn btn-sm" aria-label="Halaman sebelumnya">
            <Icon name="back" />
          </Link>
        ) : (
          <span className="join-item btn btn-sm btn-disabled" aria-hidden="true">
            <Icon name="back" />
          </span>
        )}
        {pages(current, meta.last_page).map((page, index) =>
          page === 'gap' ? (
            <span key={`gap-${index}`} className="join-item btn btn-sm btn-disabled">…</span>
          ) : (
            <Link
              key={page}
              href={href(page)}
              aria-current={page === current ? 'page' : undefined}
              className={`join-item btn btn-sm ${page === current ? 'btn-primary' : ''}`}
            >
              {page}
            </Link>
          ),
        )}
        {current < meta.last_page ? (
          <Link href={href(current + 1)} className="join-item btn btn-sm" aria-label="Halaman berikutnya">
            <Icon name="next" />
          </Link>
        ) : (
          <span className="join-item btn btn-sm btn-disabled" aria-hidden="true">
            <Icon name="next" />
          </span>
        )}
      </div>
    </nav>
  );
}
