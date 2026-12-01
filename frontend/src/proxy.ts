import { NextResponse, type NextRequest } from 'next/server';

const TOKEN_COOKIE = 'warta_token';
const GUEST_ONLY = new Set(['/login', '/register', '/forgot-password']);
// Only these paths need a session. Every other path renders normally, so an unknown URL gets
// a real 404 instead of a redirect to the sign-in page.
const PRIVATE = /^\/(?:$|dashboard(?:\/|$)|posts(?:\/|$)|users(?:\/|$)|admin(?:\/|$))/;

/**
 * Optimistic routing only: redirects by cookie presence and tags each request with a
 * request ID that is forwarded to Laravel. Real authentication happens in the API.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasToken = request.cookies.has(TOKEN_COOKIE);

  if (!hasToken && PRIVATE.test(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  if (hasToken && GUEST_ONLY.has(pathname)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const headers = new Headers(request.headers);
  headers.set('x-request-id', crypto.randomUUID());
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.svg|opengraph-image|robots.txt|sitemap.xml|media/|session/expired|api/|up$|version$).*)'],
};
