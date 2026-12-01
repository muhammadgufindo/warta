import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { NavLinks } from '@/components/NavLinks';
import { logout } from '@/lib/actions';
import { getMe } from '@/lib/me';

const roleLabels: Record<string, string> = { admin: 'Admin', member: 'Member' };

// App shell in the Gazpro admin pattern: sidebar, top bar, and account menu (DaisyUI drawer).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getMe();
  const initials = user.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const role = roleLabels[user.role] ?? user.role;

  return (
    <div className="drawer lg:drawer-open">
      <input id="app-drawer" type="checkbox" className="drawer-toggle" aria-label="Menu navigasi" />

      <div className="drawer-content flex min-h-dvh flex-col">
        <header className="navbar sticky top-0 z-30 gap-2 border-b border-base-300 bg-base-100 px-3 sm:px-5">
          <label htmlFor="app-drawer" className="btn btn-ghost btn-square lg:hidden" aria-label="Buka menu">
            <Icon name="menu" className="size-5" />
          </label>
          <Link href="/posts" className="flex items-center gap-2 font-semibold text-primary lg:hidden">
            <Logo className="size-7" />
            Warta
          </Link>
          <div className="flex-1" />

          <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" className="btn btn-ghost gap-2 px-2" aria-label="Menu akun">
              <span className="avatar avatar-placeholder">
                <span className="w-8 rounded-full bg-primary text-xs text-primary-content">{initials}</span>
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-medium leading-tight">{user.name}</span>
                <span className="block text-xs font-normal text-base-content/60">{role}</span>
              </span>
            </div>
            <div tabIndex={0} className="dropdown-content z-40 mt-2 w-64 rounded-box border border-base-300 bg-base-100 p-2 shadow-md">
              <div className="space-y-1 px-3 py-2">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-base-content/60">{user.email}</p>
                <span className={`badge badge-sm ${user.role === 'admin' ? 'badge-accent' : 'badge-ghost'}`}>{role}</span>
              </div>
              <div className="divider my-1" />
              <form action={logout}>
                <button type="submit" className="btn btn-ghost btn-sm w-full justify-start text-error">
                  <Icon name="logout" />
                  Keluar
                </button>
              </form>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-10">
          <div className="mx-auto w-full max-w-4xl">{children}</div>
        </main>
      </div>

      <div className="drawer-side z-40">
        <label htmlFor="app-drawer" aria-label="Tutup menu" className="drawer-overlay" />
        <aside className="flex min-h-full w-64 flex-col gap-6 bg-primary p-4 text-primary-content dark:border-r dark:border-base-300 dark:bg-base-100 dark:text-base-content" aria-label="Navigasi utama">
          <Link href="/posts" className="flex items-center gap-2 px-2 pt-1 dark:text-primary">
            <Logo />
            <span className="text-lg font-semibold">Warta</span>
          </Link>
          <nav aria-label="Menu utama">
            <NavLinks permissions={user.permissions} />
          </nav>
          <div className="mt-auto rounded-box bg-primary-content/10 p-3 text-xs leading-relaxed opacity-90 dark:bg-base-200">
            Masuk sebagai <span className="font-semibold">{role}</span>.{' '}
            {user.role === 'admin' ? 'Anda dapat menyetujui pendaftar dan menghapus post siapa pun untuk moderasi.' : 'Anda dapat mengubah dan menghapus post milik sendiri.'}
          </div>
        </aside>
      </div>
    </div>
  );
}
