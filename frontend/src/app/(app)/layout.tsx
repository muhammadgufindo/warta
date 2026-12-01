import Link from 'next/link';
import { DrawerClose, DrawerToggle } from '@/components/DrawerToggle';
import { Icon } from '@/components/Icon';
import { NavLinks } from '@/components/NavLinks';
import { Wordmark } from '@/components/Wordmark';
import { logout } from '@/lib/actions';
import { editionLine } from '@/lib/format';
import { getMe } from '@/lib/me';

const roleLabels: Record<string, string> = { admin: 'Admin', member: 'Member' };

// App shell: a light sidebar with the masthead, navigation, and the signed-in account.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getMe();
  const initials = user.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const role = roleLabels[user.role] ?? user.role;

  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:shadow">
        Lewati ke konten utama
      </a>
      <div className="drawer lg:drawer-open lg:bg-[linear-gradient(90deg,#fff_18rem,var(--color-paper)_18rem)]">
        <input id="app-drawer" type="checkbox" className="drawer-toggle" tabIndex={-1} aria-hidden="true" />

        <div className="drawer-content flex min-h-dvh min-w-0 flex-col lg:border-l lg:border-base-300">
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-base-300 bg-base-100/95 px-3 py-2 backdrop-blur lg:hidden">
            <DrawerToggle />
            <Link href="/posts" className="rule-hover text-primary">
              <Wordmark className="text-3xl" />
            </Link>
          </header>

          <main id="main-content" className="flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
            <div className="mx-auto w-full max-w-4xl">{children}</div>
          </main>
        </div>

        <div className="drawer-side z-40">
          <label htmlFor="app-drawer" className="drawer-overlay" aria-hidden="true" />
          <aside id="app-sidebar" className="flex min-h-full w-72 flex-col border-r border-base-300 bg-base-100 px-4 py-6 lg:border-r-0">
            <div className="relative px-3">
              <DrawerClose />
              <Link href="/posts" className="rule-hover inline-block text-primary" aria-label="Warta, ke semua post">
                <Wordmark className="text-[2.75rem]" />
              </Link>
              <p className="mt-2 font-mono text-[11px] text-muted">{editionLine()}</p>
            </div>

            <nav aria-label="Menu utama" className="mt-8">
              <NavLinks permissions={user.permissions} />
            </nav>

            <section aria-label="Akun" className="mt-auto space-y-3 rounded-box border border-base-300 bg-[var(--color-paper)] p-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-mono text-sm text-primary-content" aria-hidden="true">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                <span className={`badge badge-sm mr-1 ${user.role === 'admin' ? 'badge-accent' : 'badge-ghost'}`}>{role}</span>
                {user.role === 'admin' ? 'Menyetujui pendaftar dan memoderasi post.' : 'Mengubah dan menghapus post milik sendiri.'}
              </p>
              <form action={logout}>
                <button type="submit" className="btn btn-ghost btn-sm w-full justify-start text-error">
                  <Icon name="logout" />
                  Keluar
                </button>
              </form>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
