import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Wordmark } from '@/components/Wordmark';
import { LOG_SOURCES, listLogDates, readLogTail, type LogEntry, type LogSource } from '@/lib/logs';

export const metadata: Metadata = { title: 'Log aplikasi' };

const LIMIT = 200;
const LEVEL_FILTERS = { all: 'Semua level', info: 'Info', warn: 'Warning', error: 'Error' } as const;
type LevelFilter = keyof typeof LEVEL_FILTERS;

const levelGroup = (level = ''): Exclude<LevelFilter, 'all'> | 'debug' =>
  ['error', 'critical', 'alert', 'emergency'].includes(level) ? 'error' : ['warn', 'warning'].includes(level) ? 'warn' : level === 'debug' ? 'debug' : 'info';

const levelBadge = { error: 'badge-error', warn: 'badge-warning', info: 'badge-info', debug: 'badge-ghost' } as const;

const timeFormatter = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' });

function formatTime(value?: string): string {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? timeFormatter.format(date) : '-';
}

type SearchParams = Promise<{ source?: string; date?: string; level?: string }>;

// Public, read-only view of the newest log lines. Records are sanitized when written.
export default async function LogsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const source: LogSource = params.source === 'web' ? 'web' : 'api';
  const level: LevelFilter = params.level && params.level in LEVEL_FILTERS ? (params.level as LevelFilter) : 'all';
  const dates = await listLogDates(source);
  const date = params.date && dates.includes(params.date) ? params.date : dates[0];

  const entries = date ? await readLogTail(source, date, level === 'all' ? LIMIT : LIMIT * 5) : [];
  const shown = (level === 'all' ? entries : entries.filter((entry) => levelGroup(entry.level) === level)).slice(0, LIMIT);

  const href = (next: Partial<{ source: string; date: string; level: string }>) => {
    const query = new URLSearchParams({ source, ...(date ? { date } : {}), level, ...next });
    if (next.source && next.source !== source) query.delete('date');
    return `/logs?${query.toString()}`;
  };

  return (
    <main className="min-h-dvh bg-[var(--color-paper)]">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/posts" className="text-primary" aria-label="Warta">
            <Wordmark className="text-3xl" />
          </Link>
          <span className="text-muted" aria-hidden="true">/</span>
          <span className="text-sm font-medium">Log</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-serif text-5xl leading-none tracking-tight">Log aplikasi</h1>
            <p className="text-sm text-muted">
              {shown.length} entri terbaru{date ? ` · ${date} (UTC)` : ''}. Token, kata sandi, dan email disensor saat log ditulis.
            </p>
          </div>
          <Link href={href({})} className="btn btn-sm">Muat ulang</Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" className="tabs tabs-box tabs-sm flex-nowrap overflow-x-auto">
            {(Object.keys(LOG_SOURCES) as LogSource[]).map((key) => (
              <Link key={key} role="tab" href={href({ source: key })} aria-selected={key === source} className={`tab ${key === source ? 'tab-active' : ''}`}>
                {LOG_SOURCES[key].label}
              </Link>
            ))}
          </div>

          <div className="join">
            {(Object.keys(LEVEL_FILTERS) as LevelFilter[]).map((key) => (
              <Link key={key} href={href({ level: key })} aria-current={key === level ? 'true' : undefined} className={`btn btn-sm join-item ${key === level ? 'btn-primary' : ''}`}>
                {LEVEL_FILTERS[key]}
              </Link>
            ))}
          </div>

          {dates.length > 0 && (
            <form action="/logs" className="join">
              <input type="hidden" name="source" value={source} />
              <input type="hidden" name="level" value={level} />
              <select name="date" defaultValue={date} className="select select-sm join-item" aria-label="Tanggal log">
                {dates.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
              <button type="submit" className="btn btn-sm join-item">Lihat</button>
            </form>
          )}
        </div>

        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-14 text-center">
            <Icon name="list" className="size-8 text-base-content/40" />
            <h2 className="font-semibold">Belum ada log</h2>
            <p className="text-sm text-muted">Tidak ada entri untuk filter ini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Waktu (WIB)</th>
                  <th>Level</th>
                  <th>Event</th>
                  <th>Request</th>
                  <th className="text-right">Durasi</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((entry, index) => (
                  <LogRow key={`${entry.timestamp}-${index}`} entry={entry} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function LogRow({ entry }: { entry: LogEntry }) {
  const group = levelGroup(entry.level);
  const status = entry.response?.statusCode;

  return (
    <tr className="align-top">
      <td className="whitespace-nowrap font-mono text-xs tabular-nums">{formatTime(entry.timestamp)}</td>
      <td>
        <span className={`badge badge-sm badge-soft ${levelBadge[group]}`}>{entry.level ?? 'info'}</span>
      </td>
      <td className="min-w-64">
        <details>
          <summary className="cursor-pointer list-none">
            <span className="block font-mono text-xs text-muted">{entry.event ?? 'app.log'}</span>
            <span className="block break-words text-sm">{entry.message}</span>
          </summary>
          <pre className="mt-2 max-h-80 overflow-auto rounded-field bg-base-200 p-3 text-xs leading-relaxed">{JSON.stringify(entry, null, 2)}</pre>
        </details>
      </td>
      <td className="whitespace-nowrap font-mono text-xs">
        {entry.request?.method ? (
          <>
            <span className="font-semibold">{entry.request.method}</span> {entry.request.path}
            {typeof status === 'number' && <span className={`ml-2 ${status >= 500 ? 'text-error' : status >= 400 ? 'text-warning' : 'text-success'}`}>{status}</span>}
          </>
        ) : (
          <span className="text-muted">-</span>
        )}
      </td>
      <td className="whitespace-nowrap text-right font-mono text-xs tabular-nums">{typeof entry.durationMs === 'number' ? `${entry.durationMs} ms` : '-'}</td>
    </tr>
  );
}
