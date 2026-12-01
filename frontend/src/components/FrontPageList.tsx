const FRONT_PAGE = [
  { title: 'Menghindari N+1 query di Eloquent', meta: 'Backend · 3 menit baca' },
  { title: 'Cookie HttpOnly untuk token di browser', meta: 'Keamanan · 2 menit baca' },
  { title: 'Cache dengan versi: invalidasi tanpa SCAN', meta: 'Redis · 3 menit baca' },
];

// The numbered headline index of the sign-in "front page".
export function FrontPageList({ tone, className = '' }: { tone: 'dark' | 'light'; className?: string }) {
  const dark = tone === 'dark';
  return (
    <ol className={`border-t ${dark ? 'border-white/20' : 'border-base-300'} ${className}`} aria-label="Contoh tulisan di Warta">
      {FRONT_PAGE.map((item, index) => (
        <li key={item.title} className={`grid grid-cols-[2.5rem_1fr] gap-3 border-b py-4 ${dark ? 'border-white/15' : 'border-base-300'}`}>
          <span className={`font-mono text-xs ${dark ? 'text-white/60' : 'text-muted'}`}>{String(index + 1).padStart(2, '0')}</span>
          <span>
            <span className={`block font-serif leading-tight ${dark ? 'text-2xl' : 'text-xl'}`}>{item.title}</span>
            <span className={`mt-1 block font-mono text-xs ${dark ? 'text-white/65' : 'text-muted'}`}>{item.meta}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
