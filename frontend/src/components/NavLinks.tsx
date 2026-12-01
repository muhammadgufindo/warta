'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './Icon';

const links: { href: string; label: string; icon: IconName; exact: boolean; permission?: string }[] = [
  { href: '/posts', label: 'Semua post', icon: 'list', exact: false },
  { href: '/posts/new', label: 'Tulis post', icon: 'plus', exact: true },
  { href: '/admin/users', label: 'Pengguna', icon: 'user', exact: false, permission: 'users.view' },
];

// Hiding a link is only cosmetic; the API checks every permission again.
export function NavLinks({ permissions }: { permissions: string[] }) {
  const pathname = usePathname();

  function closeDrawer() {
    const toggle = document.getElementById('app-drawer');
    if (toggle instanceof HTMLInputElement) toggle.checked = false;
  }

  return (
    <ul className="space-y-1">
      {links
        .filter((link) => !link.permission || permissions.includes(link.permission))
        .map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname === link.href || (pathname.startsWith(`${link.href}/`) && pathname !== '/posts/new');
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={closeDrawer}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-3 rounded-field px-3 py-2.5 text-[15px] transition-colors ${
                  active ? 'bg-primary/10 font-medium text-primary' : 'text-ink hover:bg-base-200'
                }`}
              >
                {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" aria-hidden="true" />}
                <Icon name={link.icon} />
                {link.label}
              </Link>
            </li>
          );
        })}
    </ul>
  );
}
