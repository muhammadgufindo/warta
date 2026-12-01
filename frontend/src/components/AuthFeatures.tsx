'use client';

import { usePathname } from 'next/navigation';
import { Icon } from './Icon';

const FEATURES = [
  ['pencil', 'Editor teks kaya'],
  ['image', 'Hingga 6 gambar'],
  ['check', 'Draf otomatis'],
] as const;

// What Warta offers, under the shorter forms. Sign-up is long enough already, so it is left out
// there to keep that form on one screen.
export function AuthFeatures() {
  if (usePathname().startsWith('/register')) return null;

  return (
    <ul className="mx-auto hidden w-full max-w-sm grid-cols-3 gap-3 border-t border-base-300 pt-5 text-[13px] leading-snug text-muted sm:grid" aria-label="Fitur Warta">
      {FEATURES.map(([icon, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-gold/15 text-gold-dark">
            <Icon name={icon} className="size-3.5" />
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}
