export function LoadingBlock({ title = "Memuat…", rows = 3 }: { title?: string; rows?: number }) {
  return (
    <div className="loading-block" role="status" aria-live="polite" aria-label={title}>
      <span className="loading-title">{title}</span>
      <div className="loading-rows">
        {Array.from({ length: rows }, (_, index) => (
          <span className="loading-row" key={index} />
        ))}
      </div>
    </div>
  );
}
