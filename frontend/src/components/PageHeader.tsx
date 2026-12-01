// Page masthead: a mono kicker, a serif title, and an optional action on the right.
export function PageHeader({ kicker, title, action }: { kicker?: React.ReactNode; title: string; action?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-base-300 pb-6">
      <div className="min-w-0 space-y-2">
        {kicker && <p className="font-mono text-xs text-muted">{kicker}</p>}
        <h1 className="font-serif text-[2.75rem] leading-none tracking-tight sm:text-5xl">{title}</h1>
      </div>
      {action}
    </header>
  );
}
