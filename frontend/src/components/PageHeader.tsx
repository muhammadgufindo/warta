// Page header: title, an optional line under it, and an optional action on the right.
export function PageHeader({ kicker, title, action }: { kicker?: React.ReactNode; title: string; action?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[1.75rem]">{title}</h1>
        {kicker && <p className="text-sm text-muted">{kicker}</p>}
      </div>
      {action}
    </header>
  );
}
