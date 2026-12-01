import 'server-only';
import { open, readdir } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Reads the newest lines of the daily JSON log files for the public /logs page.
 * Only files that match the expected name are ever opened, so the query string cannot
 * point at another path, and at most the last 512 KB of a file is read.
 */

export const LOG_SOURCES = {
  api: { label: 'API (Laravel)', prefix: 'api', dir: process.env.API_LOG_DIR ?? '/srv/logs/api' },
  web: { label: 'Web (Next.js)', prefix: 'web', dir: process.env.LOG_DIR ?? join(/* turbopackIgnore: true */ process.cwd(), 'logs') },
} as const;

export type LogSource = keyof typeof LOG_SOURCES;
export const LOG_LEVELS = ['debug', 'info', 'warning', 'warn', 'error', 'critical', 'alert', 'emergency'] as const;

export type LogEntry = {
  timestamp?: string;
  level?: string;
  service?: string;
  event?: string;
  message?: string;
  requestId?: string;
  category?: string;
  action?: string;
  outcome?: string;
  actorUserId?: string;
  target?: { type?: string; id?: string };
  request?: { method?: string; path?: string };
  response?: { statusCode?: number | null };
  durationMs?: number;
  [key: string]: unknown;
};

const TAIL_BYTES = 2 * 1024 * 1024;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function listLogDates(source: LogSource): Promise<string[]> {
  const { dir, prefix } = LOG_SOURCES[source];
  const pattern = new RegExp(`^${prefix}-(\\d{4}-\\d{2}-\\d{2})\\.log$`);
  try {
    const files = await readdir(/* turbopackIgnore: true */ dir);
    return files
      .map((file) => pattern.exec(file)?.[1])
      .filter((date): date is string => Boolean(date))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

export async function readLogTail(source: LogSource, date: string, limit: number): Promise<LogEntry[]> {
  if (!DATE_PATTERN.test(date)) {
    return [];
  }
  const { dir, prefix } = LOG_SOURCES[source];
  let handle;
  try {
    handle = await open(join(/* turbopackIgnore: true */ dir, `${prefix}-${date}.log`), 'r');
  } catch {
    return [];
  }

  try {
    const { size } = await handle.stat();
    const length = Math.min(size, TAIL_BYTES);
    const buffer = Buffer.alloc(length);
    await handle.read(buffer, 0, length, size - length);

    const lines = buffer.toString('utf8').split('\n');
    // The first line is partial when reading starts in the middle of the file.
    if (size > length) lines.shift();

    const entries: LogEntry[] = [];
    for (let i = lines.length - 1; i >= 0 && entries.length < limit; i--) {
      const line = lines[i]?.trim();
      if (!line) continue;
      try {
        const parsed: unknown = JSON.parse(line);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) entries.push(parsed as LogEntry);
      } catch {
        // Skip lines that are not JSON.
      }
    }
    return entries;
  } finally {
    await handle.close();
  }
}

// Filters of the log view (and its CSV export).
export const LEVEL_FILTERS = { all: 'Semua level', info: 'Info', warn: 'Warning', error: 'Error' } as const;
export type LevelFilter = keyof typeof LEVEL_FILTERS;

export const CATEGORY_FILTERS = { all: 'Semua kategori', http: 'HTTP', audit: 'Audit', email: 'Email', media: 'Media', system: 'Sistem' } as const;
export type CategoryFilter = keyof typeof CATEGORY_FILTERS;

export type LogFilters = { level: LevelFilter; category: CategoryFilter; q: string; request: string };

export const levelGroup = (level = ''): 'error' | 'warn' | 'info' | 'debug' =>
  ['error', 'critical', 'alert', 'emergency'].includes(level) ? 'error' : ['warn', 'warning'].includes(level) ? 'warn' : level === 'debug' ? 'debug' : 'info';

export function categoryOf(event = ''): Exclude<CategoryFilter, 'all'> {
  if (event.startsWith('audit.')) return 'audit';
  if (event.startsWith('http.') || event.startsWith('api.')) return 'http';
  if (event.startsWith('email.')) return 'email';
  if (event.startsWith('media.')) return 'media';
  return 'system';
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseFilters(params: Record<string, string | undefined>): LogFilters {
  return {
    level: params.level && params.level in LEVEL_FILTERS ? (params.level as LevelFilter) : 'all',
    category: params.category && params.category in CATEGORY_FILTERS ? (params.category as CategoryFilter) : 'all',
    q: (params.q ?? '').trim().slice(0, 100),
    request: params.request && UUID.test(params.request) ? params.request.toLowerCase() : '',
  };
}

export function filterEntries(entries: LogEntry[], filters: LogFilters): LogEntry[] {
  const q = filters.q.toLowerCase();
  return entries.filter(
    (entry) =>
      (filters.level === 'all' || levelGroup(entry.level) === filters.level) &&
      (filters.category === 'all' || categoryOf(entry.event) === filters.category) &&
      (!filters.request || entry.requestId === filters.request) &&
      (!q || JSON.stringify(entry).toLowerCase().includes(q)),
  );
}

const MAX_READ = 2000;

/**
 * The entries to show, newest first. Tracing one request reads both sources and orders the lines
 * by time, so the web call and the API work it caused read as one story.
 */
export async function loadEntries(source: LogSource, date: string, filters: LogFilters): Promise<LogEntry[]> {
  if (filters.request) {
    const all = (await Promise.all((Object.keys(LOG_SOURCES) as LogSource[]).map((key) => readLogTail(key, date, MAX_READ)))).flat();
    return filterEntries(all, filters).sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  }
  return filterEntries(await readLogTail(source, date, MAX_READ), filters);
}
