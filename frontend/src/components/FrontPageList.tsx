const FRONT_PAGE = [
  { title: 'Menghindari N+1 query di Eloquent', meta: 'Backend · 3 menit baca' },
  { title: 'Cookie HttpOnly untuk token di browser', meta: 'Keamanan · 2 menit baca' },
  { title: 'Cache dengan versi: invalidasi tanpa SCAN', meta: 'Redis · 3 menit baca' },
];

// The numbered headline index of the sign-in "front page" (on the dark masthead).
export function FrontPageList({ className = '' }: { className?: string }) {
  return (
    <ol className={`border-t border-white/20 ${className}`} aria-label="Contoh tulisan di Warta">
      {FRONT_PAGE.map((item, index) => (
        <li key={item.title} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-white/15 py-4">
          <span className="font-mono text-xs text-white/60">{String(index + 1).padStart(2, '0')}</span>
          <span>
            <span className="block font-serif text-2xl leading-tight">{item.title}</span>
            <span className="mt-1 block font-mono text-xs text-white/65">{item.meta}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
