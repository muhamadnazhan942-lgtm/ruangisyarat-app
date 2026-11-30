import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addItem, deleteItem, updateItem, updateMaterial } from "@/app/actions/materials";

type Item = { id: string; symbol: string; hint: string | null; position: number };

export default async function EditMaterialPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const session = await requireAdmin();
  const { id } = await params;
  const { ok, error } = await searchParams;
  const supabase = await createClient();

  const { data: material } = await supabase
    .from("materials")
    .select("id, slug, title, category, level, status, description")
    .eq("id", id)
    .maybeSingle();

  if (!material) notFound();

  const { data: items } = await supabase
    .from("material_items")
    .select("id, symbol, hint, position")
    .eq("material_id", id)
    .order("position", { ascending: true });

  const rows = (items ?? []) as Item[];

  return (

      <>
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Panel admin · {material.slug}</p>
            <h1>{material.title}</h1>
            <p>Ubah isi materi dan kelola simbolnya. Perubahan langsung memengaruhi katalog pengguna.</p>
          </div>
        </section>

        {ok && <p className="detail-status" style={{ marginBottom: 14 }}>{ok}</p>}
        {error && <p className="banner">{error}</p>}

        <div className="admin-grid">
          <form action={updateMaterial} className="tile">
            <h3>Detail materi</h3>
            <input type="hidden" name="id" value={material.id} />

            <label className="field" style={{ marginTop: 10, marginBottom: 12 }}>
              <span className="small" style={{ fontWeight: 600 }}>Judul</span>
              <span className="field-box"><input name="title" defaultValue={material.title} required minLength={3} maxLength={120} /></span>
            </label>

            <div className="form-row">
              <label className="field">
                <span className="small" style={{ fontWeight: 600 }}>Kategori</span>
                <span className="field-box">
                  <select name="category" defaultValue={material.category}>
                    <option value="alphabet">alphabet</option>
                    <option value="number">number</option>
                    <option value="greeting">greeting</option>
                  </select>
                </span>
              </label>
              <label className="field">
                <span className="small" style={{ fontWeight: 600 }}>Level</span>
                <span className="field-box">
                  <select name="level" defaultValue={material.level}>
                    <option value="dasar">dasar</option>
                    <option value="menengah">menengah</option>
                    <option value="lanjut">lanjut</option>
                  </select>
                </span>
              </label>
              <label className="field">
                <span className="small" style={{ fontWeight: 600 }}>Status</span>
                <span className="field-box">
                  <select name="status" defaultValue={material.status}>
                    <option value="draft">draft</option>
                    <option value="review">review</option>
                    <option value="published">published</option>
                    <option value="archived">archived</option>
                  </select>
                </span>
              </label>
            </div>

            <label className="field" style={{ marginBottom: 14 }}>
              <span className="small" style={{ fontWeight: 600 }}>Deskripsi</span>
              <span className="field-box"><textarea name="description" rows={3} defaultValue={material.description ?? ""} maxLength={300} /></span>
            </label>

            <button className="btn" type="submit">Simpan perubahan</button>
          </form>

          <div className="tile">
            <h3>Simbol ({rows.length})</h3>

            <form action={addItem} className="row g12" style={{ margin: "12px 0 16px", alignItems: "flex-end" }}>
              <input type="hidden" name="materialId" value={material.id} />
              <label className="field" style={{ margin: 0, width: 90 }}>
                <span className="small" style={{ fontWeight: 600 }}>Simbol</span>
                <span className="field-box"><input name="symbol" maxLength={4} required /></span>
              </label>
              <label className="field" style={{ margin: 0, flex: 1 }}>
                <span className="small" style={{ fontWeight: 600 }}>Petunjuk</span>
                <span className="field-box"><input name="hint" maxLength={160} /></span>
              </label>
              <button className="btn" type="submit">Tambah</button>
            </form>

            <div className="item-editor">
              {rows.map((item) => (
                <div className="item-editor-row" key={item.id}>
                  <span className="item-symbol">{item.symbol}</span>
                  <form action={updateItem} className="inline-form" style={{ flex: 1 }}>
                    <input type="hidden" name="materialId" value={material.id} />
                    <input type="hidden" name="itemId" value={item.id} />
                    <input className="inline-input" name="hint" defaultValue={item.hint ?? ""} maxLength={160} aria-label={`Petunjuk ${item.symbol}`} />
                    <button className="link" type="submit">Simpan</button>
                  </form>
                  <form action={deleteItem}>
                    <input type="hidden" name="materialId" value={material.id} />
                    <input type="hidden" name="itemId" value={item.id} />
                    <button className="link" type="submit">Hapus</button>
                  </form>
                </div>
              ))}
            </div>

            {rows.length === 0 && <p className="tile-note">Belum ada simbol. Tambahkan minimal satu agar materi bisa dilatih.</p>}
          </div>
        </div>
      </>
  );
}
