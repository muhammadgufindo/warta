import type { Metadata } from 'next';
import Link from 'next/link';
import { CopyButton } from '@/components/CopyButton';
import { Icon } from '@/components/Icon';
import { ListToolbar } from '@/components/ListToolbar';
import { Pagination } from '@/components/Pagination';
import { PageTitle } from '@/components/TableBits';
import {
  CATEGORY_FILTERS,
  LEVEL_FILTERS,
  LOG_SOURCES,
  categoryOf,
  levelGroup,
  listLogDates,
  loadEntries,
  parseFilters,
  type LogEntry,
  type LogSource,
} from '@/lib/logs';

export const metadata: Metadata = { title: 'Log aplikasi' };

const PER_PAGE = 50;
const levelBadge = { error: 'badge-error', warn: 'badge-warning', info: 'badge-info', debug: 'badge-ghost' } as const;
const outcomeBadge: Record<string, string> = { success: 'badge-success', failure: 'badge-error', denied: 'badge-warning' };
const outcomeLabel: Record<string, string> = { success: 'Berhasil', failure: 'Gagal', denied: 'Ditolak' };
const categoryLabel = { http: 'HTTP', audit: 'Audit', email: 'Email', media: 'Media', system: 'Sistem' } as const;

const timeFormatter = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' });

function formatTime(value?: string): string {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? timeFormatter.format(date) : '-';
}

const short = (id?: string) => (id ? id.slice(0, 8) : '');

type Search = { source?: string; date?: string; level?: string; category?: string; q?: string; request?: string; page?: string };

function Stat({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-box border border-base-300 bg-base-100 px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-xl font-bold tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}

// Public, read-only view of the newest log lines (records are sanitized when written), in the
// spirit of Gazpro's audit page: search, filters, request tracing, details, and CSV export.
export default async function LogsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const source: LogSource = params.source === 'web' ? 'web' : 'api';
  const filters = parseFilters(params);
  const dates = await listLogDates(source);
  const date = params.date && dates.includes(params.date) ? params.date : dates[0];
  const entries = date ? await loadEntries(source, date, filters) : [];

  const total = entries.length;
  const lastPage = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(lastPage, params.page && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1);
  const shown = entries.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const errors = entries.filter((entry) => levelGroup(entry.level) === 'error').length;
  const warnings = entries.filter((entry) => levelGroup(entry.level) === 'warn').length;
  const audits = entries.filter((entry) => categoryOf(entry.event) === 'audit');
  const auditProblems = audits.filter((entry) => entry.outcome && entry.outcome !== 'success').length;
  const durations = entries.filter((entry) => categoryOf(entry.event) === 'http').map((entry) => entry.durationMs).filter((value): value is number => typeof value === 'number');
  const average = durations.length ? durations.reduce((sum, value) => sum + value, 0) / durations.length : null;

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ source, date: params.date, level: params.level, category: params.category, q: filters.q, request: filters.request })) {
    if (value) query.set(key, value);
  }
  const href = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(query);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return `/logs?${next.toString()}`;
  };

  return (
    <section className="space-y-6">
      <PageTitle
        title="Log aplikasi"
        subtitle={`Log terstruktur API dan web${date ? ` · ${date} (UTC)` : ''}. Data sensitif disamarkan sejak ditulis.`}
        action={
          <div className="flex gap-2">
            <Link href={href({})} className="btn btn-ghost border-base-300 bg-base-100">
              <Icon name="undo" />
              Muat ulang
            </Link>
            <a href={`/logs/export?${query.toString()}`} className="btn btn-primary" download>
              <Icon name="upload" className="size-4 rotate-180" />
              Export CSV
            </a>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Entri" value={total.toLocaleString('id-ID')} />
        <Stat label="Error" value={errors.toLocaleString('id-ID')} tone={errors ? 'text-error' : ''} />
        <Stat label="Warning" value={warnings.toLocaleString('id-ID')} tone={warnings ? 'text-warning' : ''} />
        <Stat label="Audit gagal/ditolak" value={`${auditProblems}/${audits.length}`} />
        <Stat label="Rata-rata durasi HTTP" value={average === null ? '-' : `${average.toFixed(1)} ms`} />
      </div>

      {filters.request && (
        <div role="status" className="alert alert-info alert-soft">
          <Icon name="search" className="size-5" />
          <span className="flex-1 text-sm">
            Menelusuri request <code className="font-mono">{filters.request}</code> di log API dan web.
          </span>
          <Link href={href({ request: null, page: null })} className="btn btn-sm">Tampilkan semua</Link>
        </div>
      )}

      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
        <div role="tablist" aria-label="Sumber log" className="tabs tabs-border px-3 pt-2">
          {(Object.keys(LOG_SOURCES) as LogSource[]).map((key) => (
            <Link key={key} role="tab" href={`/logs?source=${key}`} aria-selected={key === source && !filters.request} className={`tab ${key === source && !filters.request ? 'tab-active font-semibold' : ''}`}>
              {LOG_SOURCES[key].label}
            </Link>
          ))}
        </div>
        <ListToolbar
          placeholder="Cari event, pesan, path, ID"
          keep={['source', 'request']}
          filters={[
            { name: 'category', label: 'Kategori', options: Object.entries(CATEGORY_FILTERS).map(([value, label]) => [value === 'all' ? '' : value, label]) },
            { name: 'level', label: 'Level', options: Object.entries(LEVEL_FILTERS).map(([value, label]) => [value === 'all' ? '' : value, label]) },
            ...(dates.length > 1 ? [{ name: 'date', label: 'Tanggal', options: dates.map((item, index): [string, string] => [index === 0 ? '' : item, index === 0 ? `${item} (terbaru)` : item]) }] : []),
          ]}
        />

        <div className="overflow-x-auto">
          <table className="table table-sm">
            <thead>
              <tr className="bg-base-200/60">
                <th>Waktu (WIB)</th>
                <th>Level</th>
                <th>Event</th>
                <th className="hidden lg:table-cell">Aktor / target</th>
                <th>Request</th>
                <th className="text-right">Durasi</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-sm text-muted">Tidak ada entri untuk filter ini.</td>
                </tr>
              ) : (
                shown.map((entry, index) => <LogRow key={`${entry.timestamp}-${index}`} entry={entry} traceHref={entry.requestId ? href({ request: entry.requestId, category: null, level: null, q: null, page: null }) : null} />)
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-base-300 p-3">
          <Pagination meta={{ current_page: page, last_page: lastPage, per_page: PER_PAGE, total, from: total ? (page - 1) * PER_PAGE + 1 : null, to: Math.min(total, page * PER_PAGE) }} basePath="/logs" query={query.toString()} />
        </div>
      </div>
    </section>
  );
}

function LogRow({ entry, traceHref }: { entry: LogEntry; traceHref: string | null }) {
  const group = levelGroup(entry.level);
  const category = categoryOf(entry.event);
  const status = entry.response?.statusCode;

  return (
    <tr className="align-top hover:bg-base-200/40">
      <td className="whitespace-nowrap font-mono text-xs tabular-nums">{formatTime(entry.timestamp)}</td>
      <td>
        <span className={`badge badge-sm badge-soft ${levelBadge[group]}`}>{entry.level ?? 'info'}</span>
      </td>
      <td className="min-w-72">
        <details className="group">
          <summary className="cursor-pointer list-none">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="badge badge-xs badge-ghost">{categoryLabel[category]}</span>
              <span className="font-mono text-xs text-muted">{entry.event ?? 'app.log'}</span>
              {entry.outcome && <span className={`badge badge-xs badge-soft ${outcomeBadge[entry.outcome] ?? ''}`}>{outcomeLabel[entry.outcome] ?? entry.outcome}</span>}
            </span>
            <span className="mt-0.5 block break-words text-sm">{entry.message}</span>
          </summary>
          <div className="mt-2 space-y-2">
            {entry.requestId && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted">Request ID</span>
                <code className="font-mono">{entry.requestId}</code>
                <CopyButton value={entry.requestId} label="Salin request ID" />
              </div>
            )}
            <pre className="max-h-80 overflow-auto rounded-field bg-base-200 p-3 text-xs leading-relaxed">{JSON.stringify(entry, null, 2)}</pre>
          </div>
        </details>
      </td>
      <td className="hidden whitespace-nowrap font-mono text-xs lg:table-cell">
        {entry.actorUserId || entry.target ? (
          <>
            {entry.actorUserId && <span className="block">aktor {short(entry.actorUserId)}</span>}
            {entry.target?.type && <span className="block text-muted">{entry.target.type} {short(entry.target.id)}</span>}
          </>
        ) : (
          <span className="text-muted">-</span>
        )}
      </td>
      <td className="whitespace-nowrap font-mono text-xs">
        {entry.request?.method && (
          <span className="block">
            <span className="font-semibold">{entry.request.method}</span> {entry.request.path}
            {typeof status === 'number' && <span className={`ml-2 ${status >= 500 ? 'text-error' : status >= 400 ? 'text-warning' : 'text-success'}`}>{status}</span>}
          </span>
        )}
        {traceHref ? (
          <Link href={traceHref} className="text-primary hover:underline" title="Telusuri semua log request ini">
            #{short(entry.requestId)}
          </Link>
        ) : (
          !entry.request?.method && <span className="text-muted">-</span>
        )}
      </td>
      <td className="whitespace-nowrap text-right font-mono text-xs tabular-nums">{typeof entry.durationMs === 'number' ? `${entry.durationMs} ms` : '-'}</td>
    </tr>
  );
}
