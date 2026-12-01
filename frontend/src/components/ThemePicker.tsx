'use client';

import { useEffect, useState } from 'react';
import { DEFAULT_PALETTE, PALETTE_STORAGE_KEY, PALETTES } from '@/lib/palettes';

// Color theme for this device: one of the Safarana presets, kept in localStorage.
export function ThemePicker() {
  const [current, setCurrent] = useState(DEFAULT_PALETTE);

  useEffect(() => {
    setCurrent(document.documentElement.dataset.palette ?? DEFAULT_PALETTE);
  }, []);

  function choose(id: string) {
    document.documentElement.dataset.palette = id;
    setCurrent(id);
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, id);
    } catch {}
    (document.activeElement as HTMLElement | null)?.blur();
  }

  const active = PALETTES.find((palette) => palette.id === current) ?? PALETTES[0]!;

  return (
    <div className="dropdown dropdown-top w-full">
      <div tabIndex={0} role="button" className="sidebar-link w-full" aria-label={`Tema warna: ${active.name}`}>
        <span className="flex -space-x-1" aria-hidden="true">
          <span className="size-4 rounded-full ring-2 ring-white/20" style={{ background: active.primary }} />
          <span className="size-4 rounded-full ring-2 ring-white/20" style={{ background: active.accent }} />
        </span>
        <span className="flex-1">Tema</span>
        <span className="text-xs text-white/55">{active.name}</span>
      </div>
      <ul tabIndex={0} className="dropdown-content menu z-30 mb-2 max-h-80 w-56 flex-nowrap overflow-y-auto rounded-box border border-base-300 bg-base-100 p-1.5 text-ink shadow-xl" aria-label="Pilih tema warna">
        {PALETTES.map((palette) => (
          <li key={palette.id}>
            <button type="button" onClick={() => choose(palette.id)} className={palette.id === current ? 'menu-active' : ''} aria-pressed={palette.id === current}>
              <span className="flex -space-x-1" aria-hidden="true">
                <span className="size-4 rounded-full ring-2 ring-white" style={{ background: palette.primary }} />
                <span className="size-4 rounded-full ring-2 ring-white" style={{ background: palette.accent }} />
              </span>
              {palette.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
