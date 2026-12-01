import Link from 'next/link';
import type { Stats } from '@/lib/types';
import { Icon } from './Icon';

const dayFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// Hero card: total posts with a bar per day for the last two weeks, plus the supporting numbers.
export function DashboardOverview({ stats }: { stats: Stats }) {
  const max = Math.max(1, ...stats.posts_daily.map((day) => day.count));
  const last = stats.posts_daily.length - 1;
  const fortnight = stats.posts_daily.reduce((sum, day) => sum + day.count, 0);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="rounded-box bg-linear-to-br from-brand to-brand-deep p-6 text-primary-content shadow-[0_24px_50px_-30px_var(--theme-primary)]" aria-label="Ringkasan post">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-primary-content/80">Total post</p>
            <p className="mt-1 text-4xl font-bold tabular-nums">{stats.posts_total.toLocaleString('id-ID')}</p>
          </div>
          <span className="rounded-full bg-gold/25 px-3 py-1 text-xs font-semibold text-gold-light">14 hari terakhir</span>
        </div>

        <div className="mt-6 flex h-24 items-end gap-1.5" role="img" aria-label="Jumlah post per hari selama 14 hari terakhir">
          {stats.posts_daily.map((day) => (
            <div key={day.date} className="group relative flex-1">
              <div
                className={`rounded-t-md transition-colors ${day.count ? 'bg-gold-light group-hover:bg-white' : 'bg-white/15'}`}
                style={{ height: `${Math.max(6, (day.count / max) * 96)}px` }}
              />
              <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[11px] text-white group-hover:block">
                {day.count} post
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-primary-content/75">
          <span>{dayFormatter.format(new Date(stats.posts_daily[0]?.date ?? Date.now()))}</span>
          <span>{dayFormatter.format(new Date(stats.posts_daily[last]?.date ?? Date.now()))}</span>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-white/20 pt-4">
          <div>
            <dt className="text-xs text-primary-content/75">Hari ini</dt>
            <dd className="text-lg font-bold tabular-nums">{(stats.posts_daily[last]?.count ?? 0).toLocaleString('id-ID')}</dd>
          </div>
          <div>
            <dt className="text-xs text-primary-content/75">14 hari</dt>
            <dd className="text-lg font-bold tabular-nums">{fortnight.toLocaleString('id-ID')}</dd>
          </div>
          <div>
            <dt className="text-xs text-primary-content/75">Bergambar</dt>
            <dd className="text-lg font-bold tabular-nums">{stats.posts_with_image.toLocaleString('id-ID')}</dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <Link href="/posts?mine=1" className="group flex flex-col justify-between rounded-box border border-base-300 bg-base-100 p-5 transition-colors hover:border-primary/40">
          <span className="flex items-center gap-2 text-sm text-muted">
            <span className="grid size-8 place-items-center rounded-lg bg-gold/15 text-gold-dark"><Icon name="pencil" /></span>
            Post saya
          </span>
          <span className="mt-3 text-3xl font-bold tabular-nums">
            {stats.my_posts.toLocaleString('id-ID')}
            {stats.my_drafts > 0 && <span className="ml-2 text-sm font-semibold text-muted">+{stats.my_drafts} draf</span>}
          </span>
          <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Lihat post saya
            <Icon name="next" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
        <Link href="/users" className="group flex flex-col justify-between rounded-box border border-base-300 bg-base-100 p-5 transition-colors hover:border-primary/40">
          <span className="flex items-center gap-2 text-sm text-muted">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon name="user" /></span>
            Pengguna aktif
          </span>
          <span className="mt-3 text-3xl font-bold tabular-nums">{stats.users_total.toLocaleString('id-ID')}</span>
          <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Lihat pengguna
            <Icon name="next" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}
