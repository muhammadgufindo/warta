'use client';

import { Icon } from './Icon';

function setDrawer(open: boolean) {
  const toggle = document.getElementById('app-drawer');
  if (toggle instanceof HTMLInputElement) toggle.checked = open;
}

// Real buttons (keyboard reachable) that open and close the DaisyUI drawer on small screens.
export function DrawerToggle() {
  return (
    <button type="button" onClick={() => setDrawer(true)} className="btn btn-ghost btn-square" aria-label="Buka menu navigasi" aria-controls="app-sidebar">
      <Icon name="menu" className="size-5" />
    </button>
  );
}

export function DrawerClose() {
  return (
    <button type="button" onClick={() => setDrawer(false)} className="btn btn-ghost btn-square absolute -top-1 right-0 size-11 lg:hidden" aria-label="Tutup menu navigasi" aria-controls="app-sidebar">
      <Icon name="x" className="size-5" />
    </button>
  );
}
