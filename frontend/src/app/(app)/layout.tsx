import Link from 'next/link';
import { DrawerClose, DrawerToggle } from '@/components/DrawerToggle';
import { Icon } from '@/components/Icon';
import { NavGroup } from '@/components/NavLinks';
import { Wordmark } from '@/components/Wordmark';
import { logout } from '@/lib/actions';
import { getMeOrNull } from '@/lib/me';


// App shell, Safarana style: a deep-primary sidebar (brand, write button, menu groups, theme, account)
// beside a cream workspace.
export default async function AppLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  // Guests reach this shell only on the public log page; private pages are guarded by the proxy
  // and by their own API calls.
  const user = await getMeOrNull();
  const initials = user?.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() ?? '';

  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:shadow">
        Lewati ke konten utama
      </a>
      <div className="drawer lg:drawer-open">
        <input id="app-drawer" type="checkbox" className="drawer-toggle" tabIndex={-1} aria-hidden="true" />

        <div className="drawer-content flex min-h-dvh min-w-0 flex-col bg-lilac">
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-base-300 bg-base-100 px-3 py-2 lg:hidden">
            <DrawerToggle />
            <Link href="/dashboard" className="group rounded-field">
              <Wordmark markClassName="size-8" />
            </Link>
          </header>

          <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="w-full">{children}</div>
          </main>
          {modal}
        </div>

        <div className="drawer-side z-40">
          <label htmlFor="app-drawer" className="drawer-overlay" aria-hidden="true" />
          <aside id="app-sidebar" className="sidebar-surface flex min-h-full w-64 flex-col px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <Link href="/dashboard" className="group rounded-field" aria-label="Warta, ke dashboard">
                <Wordmark tone="dark" />
              </Link>
              <DrawerClose />
            </div>

            <nav aria-label="Menu utama" className="mt-7 space-y-6">
              {user && (
                <NavGroup
                  label="Menu"
                  links={[
                    { href: '/dashboard', label: 'Dashboard', icon: 'grid', exact: true },
                    { href: '/posts', label: 'Post', icon: 'list', exact: false },
                    { href: '/users', label: 'Pengguna', icon: 'user', exact: false },
                  ]}
                />
              )}
              <NavGroup
                label="Sistem"
                links={[
                  ...(user?.permissions.includes('roles.manage')
                    ? [
                        { href: '/roles', label: 'Role', icon: 'shield' as const, exact: false },
                        { href: '/permissions', label: 'Permission', icon: 'key' as const, exact: false },
                      ]
                    : []),
                  { href: '/logs', label: 'Log aplikasi', icon: 'chart', exact: false },
                ]}
              />
            </nav>

            <div className="mt-auto space-y-3 border-t border-white/10 pt-4">
              {user ? (
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold-light text-sm font-semibold text-brand-deep" aria-hidden="true">
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                    <p className="truncate text-xs text-white/60">{user.role_name ?? user.role} · {user.email}</p>
                  </div>
                  <form action={logout}>
                    <button type="submit" className="btn btn-ghost btn-sm btn-square text-white/60 hover:bg-error hover:text-white" aria-label="Keluar" title="Keluar">
                      <Icon name="logout" />
                    </button>
                  </form>
                </div>
              ) : (
                <Link href="/login" className="btn btn-gold w-full">Masuk</Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
