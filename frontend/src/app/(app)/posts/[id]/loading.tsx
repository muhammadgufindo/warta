// Mirrors the detail layout: breadcrumb and actions, the article card, and the side cards.
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-5" aria-busy="true" aria-label="Memuat post">
      <div className="flex items-center justify-between">
        <div className="skeleton h-5 w-64" />
        <div className="skeleton h-10 w-32" />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-5 rounded-box border border-base-300 bg-base-100 p-5 sm:p-10">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton h-10 w-3/4" />
          <div className="flex items-center gap-3">
            <div className="skeleton size-11 rounded-full" />
            <div className="skeleton h-4 w-40" />
          </div>
          <div className="skeleton aspect-[2/1] w-full rounded-box" />
          <div className="space-y-2">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-5/6" />
            <div className="skeleton h-4 w-2/3" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="skeleton h-56 rounded-box" />
          <div className="skeleton h-72 rounded-box" />
        </div>
      </div>
    </div>
  );
}
