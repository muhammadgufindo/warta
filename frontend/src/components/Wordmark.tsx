// The Warta masthead, set in the serif display face.
export function Wordmark({ className = 'text-3xl' }: { className?: string }) {
  return <span className={`font-serif leading-none tracking-tight ${className}`}>Warta</span>;
}
