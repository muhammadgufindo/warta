'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './Icon';

type NavLink = { href: string; label: string; icon: IconName; exact: boolean; badge?: number | null; badgeLabel?: string };

function closeDrawer() {
  const toggle = document.getElementById('app-drawer');
  if (toggle instanceof HTMLInputElement) toggle.checked = false;
}

// One labelled group of sidebar links. Hiding a link is cosmetic; the API checks permissions.
export function NavGroup({ label, links }: { label?: string; links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <div>
      {label && <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-white/50">{label}</p>}
      <ul className="space-y-1">
        {links.map((link) => {
          const active = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={closeDrawer}
                aria-current={active ? 'page' : undefined}
                className="sidebar-link"
              >
                <Icon name={link.icon} className="size-[18px]" />
                <span className="flex-1">{link.label}</span>
                {link.badge ? <span className="badge badge-sm border-0 bg-white/15 text-white" aria-label={`${link.badge} ${link.badgeLabel ?? ''}`.trim()}>{link.badge}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
