import { LoadingBlock } from "@/components/loading-block";

export default function Loading() {
  return (
    <div className="shell">
      <div className="app-main">
        <LoadingBlock title="Menyiapkan halaman…" rows={4} />
      </div>
    </div>
  );
}
