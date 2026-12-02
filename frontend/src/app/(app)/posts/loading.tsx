// Mirrors the list layout: title row, then the table card with its filter bar and rows.
export default function Loading() {
  return (
    <section className="space-y-6" aria-busy="true" aria-label="Memuat post">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <div className="skeleton h-8 w-32" />
          <div className="skeleton h-4 w-72" />
        </div>
        <div className="skeleton h-10 w-32" />
      </div>
      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
        <div className="flex flex-col gap-3 border-b border-base-300 p-3 lg:flex-row">
          <div className="skeleton h-10 w-full lg:max-w-xs" />
          <div className="grid grid-cols-2 gap-2 sm:flex lg:ml-auto">
            {[0, 1, 2, 3].map((item) => <div key={item} className="skeleton h-10 w-full sm:w-40" />)}
          </div>
        </div>
        <div className="h-10 bg-base-200/60" />
        <div className="divide-y divide-base-300">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="flex items-center gap-3 px-4 py-3">
              <div className="skeleton size-12 rounded-lg" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-1/2" />
                <div className="skeleton h-3 w-1/3" />
              </div>
              <div className="skeleton hidden h-8 w-32 md:block" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
