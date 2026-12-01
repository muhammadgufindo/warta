import { NextResponse, type NextRequest } from 'next/server';
import { writeLog } from '@/lib/log';
import { TOKEN_COOKIE } from '@/lib/session';

// Server Components cannot change cookies, so an expired token is cleared here.
export function GET(request: NextRequest) {
  writeLog({ level: 'info', event: 'auth.session.expired', fields: { requestId: request.headers.get('x-request-id') } });
  const response = NextResponse.redirect(new URL('/login?status=expired', request.url));
  response.cookies.delete(TOKEN_COOKIE);
  return response;
}
