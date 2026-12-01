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
  request?: { method?: string; path?: string };
  response?: { statusCode?: number | null };
  durationMs?: number;
  [key: string]: unknown;
};

const TAIL_BYTES = 512 * 1024;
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
