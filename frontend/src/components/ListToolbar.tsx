'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Icon } from './Icon';

export type ToolbarFilter = { name: string; label: string; options: [value: string, label: string][] };

/**
 * The filter bar for lists: search on the left (applied after typing pauses), selects on the right
 * (applied at once), and Reset while anything is filtered. Everything lives in the URL, so a
 * filtered list can be shared and the server does the filtering.
 */
export function ListToolbar({ placeholder, filters = [], keep = [] }: { placeholder: string; filters?: ToolbarFilter[]; keep?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const first = useRef(true);

  // Always start from the URL as it is now, not from the render that scheduled the change.
  function apply(changes: Record<string, string>) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  // Search waits for a short pause in typing, and does nothing when the URL already matches.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (search.trim() !== (new URLSearchParams(window.location.search).get('q') ?? '')) {
        apply({ q: search.trim() });
      }
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed value triggers a search
  }, [search]);

  const filtered = Boolean(params.get('q')) || filters.some((filter) => params.get(filter.name));

  function reset() {
    setSearch('');
    const next = new URLSearchParams();
    for (const key of keep) {
      const value = params.get(key);
      if (value) next.set(key, value);
    }
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  return (
    <div className="flex flex-col gap-3 border-b border-base-300 p-3 lg:flex-row lg:items-center" aria-busy={pending}>
      <label className="input input-sm h-10 w-full lg:max-w-xs">
        <Icon name="search" className="size-4 text-muted" />
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={placeholder} aria-label={placeholder} className="grow" />
        {pending && <span className="loading loading-spinner loading-xs text-muted" aria-hidden="true" />}
      </label>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:ml-auto lg:flex-nowrap">
        {filters.map((filter) => (
          <select
            key={filter.name}
            aria-label={filter.label}
            className="select select-sm h-10 w-full bg-base-100 sm:w-40"
            value={params.get(filter.name) ?? ''}
            onChange={(event) => apply({ [filter.name]: event.target.value })}
          >
            {filter.options.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        ))}
        {filtered && (
          <button type="button" className="btn btn-ghost btn-sm h-10 text-muted" onClick={reset}>
            <Icon name="x" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
