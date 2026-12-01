'use client';

import { Icon } from './Icon';

// A real button (keyboard reachable) that opens the DaisyUI drawer on small screens.
export function DrawerToggle() {
  function open() {
    const toggle = document.getElementById('app-drawer');
    if (toggle instanceof HTMLInputElement) toggle.checked = true;
  }

  return (
    <button type="button" onClick={open} className="btn btn-ghost btn-square" aria-label="Buka menu navigasi" aria-controls="app-sidebar">
      <Icon name="menu" className="size-5" />
    </button>
  );
}
