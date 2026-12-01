// Warta mark: a folded page with a stroke, drawn inline so it follows the theme colors.
export function Logo({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="currentColor" opacity="0.14" />
      <path d="M9 8h10l4 4v12H9z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M13 16h6M13 20h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
