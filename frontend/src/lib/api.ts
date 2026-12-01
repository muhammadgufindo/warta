import 'server-only';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { writeLog } from './log';
import { getToken } from './session';
import type { FieldErrors } from './types';

export const REQUEST_ID_HEADER = 'x-request-id';

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:8000').replace(/\/+$/, '');

export type ApiResult<T> =
  | { ok: true; status: number; body: T }
  | { ok: false; status: number; message: string; code?: string; errors: FieldErrors };

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: FormData | Record<string, unknown>;
  auth?: boolean;
};

/**
 * Calls the Laravel API from the Next.js server. The bearer token comes from the HttpOnly
 * cookie, and the client address is forwarded so Laravel rate limits per visitor.
 */
export async function api<T>(path: string, { method = 'GET', body, auth = true }: RequestOptions = {}): Promise<ApiResult<T>> {
  const incoming = await headers();
  const requestId = incoming.get(REQUEST_ID_HEADER) ?? crypto.randomUUID();
  const requestHeaders = new Headers({ Accept: 'application/json', [REQUEST_ID_HEADER]: requestId });
  const forwardedFor = incoming.get('x-forwarded-for');

  if (forwardedFor) {
    requestHeaders.set('X-Forwarded-For', forwardedFor);
  }

  if (auth) {
    const token = await getToken();
    if (!token) {
      return { ok: false, status: 401, message: 'Sesi berakhir. Silakan masuk kembali.', errors: {} };
    }
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  const startedAt = performance.now();
  const logFields = (statusCode: number | null) => ({
    requestId,
    request: { method, path: routePattern(path) },
    response: { statusCode },
    durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
  });

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: payload,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    writeLog({
      level: 'error',
      event: 'api.request.unreachable',
      fields: { ...logFields(null), error: { name: error instanceof Error ? error.name : 'UnknownError' } },
    });
    return { ok: false, status: 503, message: 'Server API tidak dapat dihubungi. Coba lagi sebentar.', errors: {} };
  }

  writeLog({
    level: response.status >= 500 ? 'error' : response.status >= 400 ? 'warn' : 'info',
    event: response.ok ? 'api.request.completed' : 'api.request.failed',
    fields: logFields(response.status),
  });

  const json: unknown = await response.json().catch(() => null);

  if (response.ok) {
    return { ok: true, status: response.status, body: json as T };
  }

  const error = (json ?? {}) as { message?: unknown; errors?: unknown; code?: unknown };
  const code = typeof error.code === 'string' ? error.code : undefined;
  return {
    ok: false,
    status: response.status,
    // Account-state errors carry a user-facing message from the API.
    message: code && typeof error.message === 'string' ? error.message : messageFor(response.status, error.message),
    code,
    errors: isFieldErrors(error.errors) ? error.errors : {},
  };
}

/**
 * For Server Components: returns the body or ends rendering with the matching page.
 */
export async function apiOrFail<T>(path: string): Promise<T> {
  const result = await api<T>(path);

  if (result.ok) {
    return result.body;
  }
  if (result.status === 401) {
    redirect('/session/expired');
  }
  if (result.status === 404) {
    notFound();
  }
  throw new Error(result.message);
}

// Logs /api/posts/<uuid> as /api/posts/{id}, so log lines group by endpoint.
function routePattern(path: string): string {
  return path.split('?')[0]!.replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\/|$)/gi, '/{id}');
}

function messageFor(status: number, message: unknown): string {
  switch (status) {
    case 401:
      return 'Sesi berakhir. Silakan masuk kembali.';
    case 403:
      return 'Anda tidak memiliki izin untuk melakukan aksi ini.';
    case 404:
      return 'Data tidak ditemukan.';
    case 413:
      return 'Ukuran gambar terlalu besar. Maksimal 4 MB.';
    case 422:
      // Field errors are shown under each field; Laravel's English summary is not shown.
      return 'Periksa kembali isian yang ditandai.';
    case 429:
      return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
    default:
      return 'Terjadi kesalahan pada server. Coba lagi sebentar.';
  }
}

function isFieldErrors(value: unknown): value is FieldErrors {
  return typeof value === 'object' && value !== null && Object.values(value).every((v) => Array.isArray(v));
}
