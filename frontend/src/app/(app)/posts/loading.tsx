export default function Loading() {
  return (
    <section className="space-y-6" aria-busy="true" aria-label="Memuat post">
      <div className="space-y-2">
        <div className="skeleton h-7 w-40" />
        <div className="skeleton h-4 w-56" />
      </div>
      {[0, 1, 2].map((item) => (
        <div key={item} className="space-y-3 rounded-box border border-base-300 bg-base-100 p-5">
          <div className="skeleton h-3 w-40" />
          <div className="skeleton h-5 w-3/4" />
          <div className="skeleton h-4 w-full" />
        </div>
      ))}
    </section>
  );
}
