import { requireAdmin } from "@/lib/auth";
import { createMaterial } from "@/app/actions/materials";

export default async function NewMaterialPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await requireAdmin();
  const { error } = await searchParams;

  return (

      <>
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Panel admin</p>
            <h1>Materi baru</h1>
            <p>Materi dibuat sebagai draf. Tambahkan simbol setelah materi tersimpan.</p>
          </div>
        </section>

        {error && <p className="banner">{error}</p>}

        <form action={createMaterial} className="tile" style={{ maxWidth: 640 }}>
          <label className="field" style={{ marginBottom: 14 }}>
            <span className="small" style={{ fontWeight: 600 }}>Judul</span>
            <span className="field-box"><input name="title" required minLength={3} maxLength={120} /></span>
          </label>

          <label className="field" style={{ marginBottom: 14 }}>
            <span className="small" style={{ fontWeight: 600 }}>Slug (opsional)</span>
            <span className="field-box"><input name="slug" placeholder="otomatis dari judul" maxLength={60} /></span>
          </label>

          <div className="form-row">
            <label className="field">
              <span className="small" style={{ fontWeight: 600 }}>Kategori</span>
              <span className="field-box">
                <select name="category" defaultValue="alphabet">
                  <option value="alphabet">alphabet</option>
                  <option value="number">number</option>
                  <option value="greeting">greeting</option>
                </select>
              </span>
            </label>

            <label className="field">
              <span className="small" style={{ fontWeight: 600 }}>Level</span>
              <span className="field-box">
                <select name="level" defaultValue="dasar">
                  <option value="dasar">dasar</option>
                  <option value="menengah">menengah</option>
                  <option value="lanjut">lanjut</option>
                </select>
              </span>
            </label>

            <label className="field">
              <span className="small" style={{ fontWeight: 600 }}>Status</span>
              <span className="field-box">
                <select name="status" defaultValue="draft">
                  <option value="draft">draft</option>
                  <option value="review">review</option>
                  <option value="published">published</option>
                  <option value="archived">archived</option>
                </select>
              </span>
            </label>
          </div>

          <label className="field" style={{ marginBottom: 16 }}>
            <span className="small" style={{ fontWeight: 600 }}>Deskripsi</span>
            <span className="field-box"><textarea name="description" rows={3} maxLength={300} /></span>
          </label>

          <div className="row g12">
            <button className="btn" type="submit">Simpan materi</button>
            <a className="btn ghost-dark" href="/admin/materi">Batal</a>
          </div>
        </form>
      </>
  );
}
