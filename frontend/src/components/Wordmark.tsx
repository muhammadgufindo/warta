// Brand: a square mark (a folded page with a stroke) and the name.
// On light backgrounds the mark uses the primary color; on the dark sidebar, the accent.
export function BrandMark({ className = 'size-9', tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="10" style={{ fill: tone === 'dark' ? 'var(--theme-accent)' : 'var(--theme-primary)' }} />
      <path d="M11 10h10l5 5v11H11z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M15 18h7M15 22h5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = '', markClassName = 'size-9', label = true, tone = 'light' }: { className?: string; markClassName?: string; label?: boolean; tone?: 'light' | 'dark' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className={`${markClassName} transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:-rotate-6 motion-reduce:transition-none`} tone={tone} />
      {label && <span className={`text-lg font-semibold tracking-tight decoration-gold decoration-2 underline-offset-4 group-hover:underline ${tone === 'dark' ? 'text-white' : 'text-ink'}`}>Warta</span>}
    </span>
  );
}
