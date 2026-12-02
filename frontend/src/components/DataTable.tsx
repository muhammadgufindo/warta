import type { ReactNode } from 'react';
import type { PaginationMeta } from '@/lib/types';
import { Pagination } from './Pagination';

export type Column = { label: string; className?: string };

type Props = {
  columns: (Column | false)[];
  /** Number of rows passed as children; zero shows the empty message. */
  rows: number;
  empty: string;
  /** Anything above the filters, such as the source tabs on the log page. */
  header?: ReactNode;
  /** Usually a ListToolbar. */
  toolbar?: ReactNode;
  pagination?: { meta: PaginationMeta; basePath: string; query: string };
  compact?: boolean;
  children: ReactNode;
};

/**
 * The frame every list page shares: card, filter bar, table head, empty state and pagination.
 * Pages only write their own rows, because the columns differ per list.
 */
export function DataTable({ columns, rows, empty, header, toolbar, pagination, compact = false, children }: Props) {
  const shown = columns.filter((column): column is Column => column !== false);

  return (
    <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
      {header}
      {toolbar}
      <div className="overflow-x-auto">
        <table className={`table ${compact ? 'table-sm' : ''}`}>
          <thead>
            <tr className="bg-base-200/60">
              {shown.map((column) => (
                <th key={column.label} className={column.className}>{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows === 0 ? (
              <tr>
                <td colSpan={shown.length} className="py-14 text-center text-sm text-muted">{empty}</td>
              </tr>
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>
      {pagination && pagination.meta.total > 0 && (
        <div className="border-t border-base-300 p-3">
          <Pagination {...pagination} />
        </div>
      )}
    </div>
  );
}
