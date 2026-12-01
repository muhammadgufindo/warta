// Public: lets CI confirm which commit production runs.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ revision: process.env.APP_REVISION ?? 'local' }, { headers: { 'Cache-Control': 'no-store' } });
}
