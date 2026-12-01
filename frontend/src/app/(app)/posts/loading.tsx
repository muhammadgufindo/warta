export default function Loading() {
  return (
    <section className="space-y-8" aria-busy="true" aria-label="Memuat post">
      <div className="space-y-3 border-b border-base-300 pb-6">
        <div className="skeleton h-3 w-40" />
        <div className="skeleton h-11 w-64" />
      </div>
      <div className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
        {[0, 1, 2].map((item) => (
          <div key={item} className="space-y-3 p-6">
            <div className="skeleton h-3 w-48" />
            <div className="skeleton h-7 w-3/4" />
            <div className="skeleton h-4 w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}
