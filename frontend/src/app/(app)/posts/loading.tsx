export default function Loading() {
  return (
    <section className="space-y-6" aria-busy="true" aria-label="Memuat post">
      <div className="skeleton h-9 w-48" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => <div key={item} className="skeleton h-24 rounded-box" />)}
      </div>
      <div className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-4 p-5">
            <div className="skeleton size-16 rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
