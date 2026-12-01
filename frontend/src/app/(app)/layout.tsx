import Link from 'next/link';
import { DrawerClose, DrawerToggle } from '@/components/DrawerToggle';
import { Icon } from '@/components/Icon';
import { NavGroup } from '@/components/NavLinks';
import { Wordmark } from '@/components/Wordmark';
import { logout } from '@/lib/actions';
import { getMe } from '@/lib/me';

const roleLabels: Record<string, string> = { admin: 'Admin', member: 'Member' };

// App shell: light sidebar (brand, labelled groups, account row) and a lilac workspace.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getMe();
  const canReview = user.permissions.includes('users.view');
  const initials = user.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:shadow">
        Lewati ke konten utama
      </a>
      <div className="drawer lg:drawer-open">
        <input id="app-drawer" type="checkbox" className="drawer-toggle" tabIndex={-1} aria-hidden="true" />

        <div className="drawer-content flex min-h-dvh min-w-0 flex-col bg-lilac">
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-base-300 bg-base-100/95 px-3 py-2 backdrop-blur lg:hidden">
            <DrawerToggle />
            <Link href="/posts" className="rounded-field">
              <Wordmark markClassName="size-8" />
            </Link>
          </header>

          <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>

        <div className="drawer-side z-40">
          <label htmlFor="app-drawer" className="drawer-overlay" aria-hidden="true" />
          <aside id="app-sidebar" className="flex min-h-full w-72 flex-col border-r border-base-300 bg-base-100 p-4">
            <div className="flex items-center justify-between px-2 pt-1">
              <Link href="/posts" className="rounded-field" aria-label="Warta, ke semua post">
                <Wordmark />
              </Link>
              <DrawerClose />
            </div>

            <nav aria-label="Menu utama" className="mt-8 space-y-6">
              <NavGroup
                label="Menu"
                links={[
                  { href: '/posts', label: 'Semua post', icon: 'grid', exact: false },
                  { href: '/posts/new', label: 'Tulis post', icon: 'pencil', exact: true },
                ]}
              />
              {canReview && (
                <NavGroup label="Admin" links={[{ href: '/admin/users', label: 'Pengguna', icon: 'user', exact: false }]} />
              )}
            </nav>

            <div className="mt-auto flex items-center gap-3 rounded-2xl border border-base-300 p-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary" aria-hidden="true">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-muted">{roleLabels[user.role] ?? user.role} · {user.email}</p>
              </div>
              <form action={logout}>
                <button type="submit" className="btn btn-ghost btn-sm btn-square text-muted hover:text-error" aria-label="Keluar" title="Keluar">
                  <Icon name="logout" />
                </button>
              </form>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
