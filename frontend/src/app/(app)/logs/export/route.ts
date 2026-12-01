import { categoryOf, listLogDates, loadEntries, parseFilters, type LogSource } from '@/lib/logs';

// CSV of the log view with the same filters (like Gazpro's audit export). Values are already
// sanitized in the log files; formula-looking cells are prefixed so spreadsheets do not run them.
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const source: LogSource = params.source === 'web' ? 'web' : 'api';
  const filters = parseFilters(params);
  const dates = await listLogDates(source);
  const date = params.date && dates.includes(params.date) ? params.date : dates[0];
  const entries = date ? await loadEntries(source, date, filters) : [];

  const cell = (value: unknown) => {
    let text = value === undefined || value === null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const header = ['timestamp', 'level', 'category', 'event', 'message', 'outcome', 'actorUserId', 'target', 'requestId', 'method', 'path', 'status', 'durationMs', 'metadata'];
  const rows = entries.map((entry) =>
    [entry.timestamp, entry.level, categoryOf(entry.event), entry.event, entry.message, entry.outcome, entry.actorUserId, entry.target ? `${entry.target.type ?? ''}:${entry.target.id ?? ''}` : '', entry.requestId, entry.request?.method, entry.request?.path, entry.response?.statusCode, entry.durationMs, entry.metadata]
      .map(cell)
      .join(','),
  );

  return new Response([header.join(','), ...rows].join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="warta-log-${source}-${date ?? 'kosong'}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
