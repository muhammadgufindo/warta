import { NextResponse, type NextRequest } from 'next/server';

const TOKEN_COOKIE = 'warta_token';
const GUEST_ONLY = new Set(['/login', '/register']);
// Readable with or without a session.
const PUBLIC = new Set(['/logs', '/verify-email']);

/**
 * Optimistic routing only: redirects by cookie presence and tags each request with a
 * request ID that is forwarded to Laravel. Real authentication happens in the API.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasToken = request.cookies.has(TOKEN_COOKIE);

  if (PUBLIC.has(pathname)) {
    return NextResponse.next();
  }
  if (!hasToken && !GUEST_ONLY.has(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  if (hasToken && GUEST_ONLY.has(pathname)) {
    return NextResponse.redirect(new URL('/posts', request.url));
  }

  const headers = new Headers(request.headers);
  headers.set('x-request-id', crypto.randomUUID());
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.svg|visuals/|media/|session/expired|api/|up$|version$).*)'],
};
