'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './Icon';

type NavLink = { href: string; label: string; icon: IconName; exact: boolean; badge?: number | null };

function closeDrawer() {
  const toggle = document.getElementById('app-drawer');
  if (toggle instanceof HTMLInputElement) toggle.checked = false;
}

// One labelled group of sidebar links. Hiding a link is cosmetic; the API checks permissions.
export function NavGroup({ label, links }: { label: string; links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <div>
      <p className="px-3 pb-2 text-xs font-semibold text-muted">{label}</p>
      <ul className="space-y-1">
        {links.map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname === link.href || (pathname.startsWith(`${link.href}/`) && pathname !== '/posts/new');
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={closeDrawer}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active ? 'bg-primary/10 font-semibold text-primary' : 'font-medium text-ink hover:bg-base-200'
                }`}
              >
                <Icon name={link.icon} className={`size-[18px] ${active ? 'text-primary' : 'text-muted'}`} />
                <span className="flex-1">{link.label}</span>
                {link.badge ? <span className="badge badge-sm badge-primary" aria-label={`${link.badge} menunggu`}>{link.badge}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
