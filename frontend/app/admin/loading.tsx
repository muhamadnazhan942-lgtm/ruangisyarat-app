import { LoadingBlock } from "@/components/loading-block";

export default function Loading() {
  return (
    <div className="admin">
      <div className="admin-main">
        <LoadingBlock title="Memuat panel admin…" rows={5} />
      </div>
    </div>
  );
}
