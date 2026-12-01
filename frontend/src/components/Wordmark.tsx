// Brand: a square mark (a folded page with a stroke) and the name.
export function BrandMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#1613ec" />
      <path d="M11 10h10l5 5v11H11z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M15 18h7M15 22h5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = '', markClassName = 'size-9', label = true }: { className?: string; markClassName?: string; label?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className={markClassName} />
      {label && <span className="text-lg font-bold tracking-tight text-ink">Warta</span>}
    </span>
  );
}
