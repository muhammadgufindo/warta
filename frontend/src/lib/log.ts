import 'server-only';
import { createWriteStream, mkdirSync, readdirSync, unlinkSync, type WriteStream } from 'node:fs';
import { join } from 'node:path';

/**
 * Gazpro-style structured logger: one JSON line per record, written to stdout and to a
 * daily file (logs/web-YYYY-MM-DD.log, UTC) that is kept for LOG_DAILY_DAYS days.
 * Logging must never change request behavior, so every failure here is swallowed.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';
type LogValue = string | number | boolean | null | undefined | LogValue[] | { [key: string]: LogValue };

const messages = {
  'api.request.completed': 'API call completed',
  'api.request.failed': 'API call failed',
  'api.request.unreachable': 'API server unreachable',
  'auth.session.expired': 'Session expired',
} as const;

export type LogEvent = keyof typeof messages;

// turbopackIgnore keeps the build from tracing the whole project for these runtime-only paths.
const LOG_DIR = process.env.LOG_DIR ?? join(/* turbopackIgnore: true */ process.cwd(), 'logs');
const LOG_DAYS = Math.max(1, Number.parseInt(process.env.LOG_DAILY_DAYS ?? '14', 10) || 14);
const SENSITIVE_KEY = /(authorization|cookie|token|password|passwd|secret|credential|api.?key|private.?key|email.?address|phone|request.?body|response.?body)/i;
const RESERVED_KEYS = new Set(['timestamp', 'level', 'service', 'environment', 'event', 'message']);
const FILE_PATTERN = /^web-(\d{4}-\d{2}-\d{2})\.log$/;

let stream: WriteStream | null = null;
let streamDate = '';

function sanitize(value: LogValue, key: string, depth: number): LogValue {
  if (value === undefined) return undefined;
  if (key && SENSITIVE_KEY.test(key)) return '[REDACTED]';
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);
  // eslint-disable-next-line no-control-regex
  if (typeof value === 'string') return value.replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 500);
  if (depth >= 5) return '[MAX_DEPTH]';
  if (Array.isArray(value)) return value.slice(0, 25).map((item) => sanitize(item, '', depth + 1) ?? null);

  const result: Record<string, LogValue> = {};
  for (const [childKey, childValue] of Object.entries(value).slice(0, 50)) {
    if (depth === 0 && RESERVED_KEYS.has(childKey)) continue;
    const normalized = sanitize(childValue, childKey, depth + 1);
    if (normalized !== undefined) result[childKey] = normalized;
  }
  return result;
}

function dailyStream(date: string): WriteStream | null {
  if (stream && streamDate === date) return stream;

  stream?.end();
  stream = null;
  streamDate = date;

  mkdirSync(/* turbopackIgnore: true */ LOG_DIR, { recursive: true });
  pruneOldFiles(date);
  stream = createWriteStream(join(/* turbopackIgnore: true */ LOG_DIR, `web-${date}.log`), { flags: 'a', mode: 0o640 });
  stream.on('error', () => {
    stream = null;
  });
  return stream;
}

function pruneOldFiles(today: string): void {
  const cutoff = Date.parse(`${today}T00:00:00Z`) - (LOG_DAYS - 1) * 86_400_000;
  for (const file of readdirSync(/* turbopackIgnore: true */ LOG_DIR)) {
    const match = FILE_PATTERN.exec(file);
    if (match?.[1] && Date.parse(`${match[1]}T00:00:00Z`) < cutoff) {
      unlinkSync(join(/* turbopackIgnore: true */ LOG_DIR, file));
    }
  }
}

export function writeLog(input: { level: LogLevel; event: LogEvent; message?: string; fields?: Record<string, LogValue> }): void {
  try {
    const now = new Date();
    const fields = sanitize(input.fields ?? {}, '', 0);
    const line = `${JSON.stringify({
      timestamp: now.toISOString(),
      level: input.level,
      service: 'warta-web',
      environment: process.env.NODE_ENV ?? 'unknown',
      event: input.event,
      message: input.message ? String(sanitize(input.message, '', 0)) : messages[input.event],
      ...(fields && typeof fields === 'object' && !Array.isArray(fields) ? fields : {}),
    })}\n`;

    process.stdout.write(line);

    try {
      dailyStream(now.toISOString().slice(0, 10))?.write(line);
    } catch {
      // The stdout record above is enough when the log directory is not writable.
    }
  } catch {
    // Observability must never change request behavior.
  }
}
