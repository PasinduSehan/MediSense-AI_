export default function LoadingSkeleton() {
  return (
    <section className="mx-4 mt-8 space-y-4 md:mx-6" aria-busy="true" aria-label="Loading results">
      <div className="glass-card p-6">
        <div className="skeleton mb-4 h-6 w-48" />
        <div className="space-y-3">
          <div className="shimmer-loader h-4 w-full rounded" />
          <div className="shimmer-loader h-4 w-5/6 rounded" />
          <div className="shimmer-loader h-4 w-4/6 rounded" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="skeleton h-32 rounded-2xl" />
        <div className="skeleton h-32 rounded-2xl" />
      </div>
    </section>
  )
}
