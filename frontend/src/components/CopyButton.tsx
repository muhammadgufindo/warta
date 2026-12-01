'use client';

import { useState } from 'react';
import { Icon } from './Icon';

// Copies a value (e.g. a request ID) and confirms briefly.
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className="btn btn-ghost btn-xs gap-1"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {}
      }}
      aria-label={label}
    >
      <Icon name={copied ? 'check' : 'list'} className="size-3.5" />
      {copied ? 'Tersalin' : 'Salin'}
    </button>
  );
}
