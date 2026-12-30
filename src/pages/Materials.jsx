import { useEffect, useRef, useState } from "react";
import { api, formatDate, uploadFile } from "../api";
import { useAuth } from "../auth";

const emptyForm = {
  teachingId: "",
  title: "",
  description: "",
  fileUrl: "",
};

export default function Materials() {
  const { user } = useAuth();
  const canCreate = user.role !== "student";

  const [materials, setMaterials] = useState([]);
  const [teachings, setTeachings] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [materialList, teachingList] = await Promise.all([
        api.materials(),
        canCreate ? api.teachings() : Promise.resolve([]),
      ]);

      setMaterials(materialList);
      setTeachings(
        user.role === "teacher"
          ? teachingList.filter(
              (teaching) => teaching.teacher?.userId === user.id,
            )
          : teachingList,
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      let fileUrl = form.fileUrl;

      if (file) {
        const uploaded = await uploadFile(file);
        fileUrl = uploaded.url;
      }

      await api.createMaterial({ ...form, fileUrl });
      setForm(emptyForm);
      setFile(null);

      if (fileInput.current) fileInput.current.value = "";

      setNotice("Materi berhasil ditambahkan.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Materi</h2>
          <p className="muted">
            {canCreate
              ? "Bagikan materi untuk pengajaran yang Anda ampu."
              : "Materi yang dibagikan guru untuk kelas Anda."}
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {canCreate && (
        <form className="panel" onSubmit={handleSubmit}>
          <h3 className="panel-title">Tambah materi</h3>

          <div className="form-grid">
            <label className="field span-2">
              <span>Pengajaran</span>
              <select
                name="teachingId"
                value={form.teachingId}
                onChange={updateField}
                required
              >
                <option value="">Pilih pengajaran</option>
                {teachings.map((teaching) => (
                  <option key={teaching.id} value={teaching.id}>
                    {teaching.subject?.name} · {teaching.class?.name} ·{" "}
                    {teaching.teacher?.user?.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field span-2">
              <span>Judul</span>
              <input
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="Contoh: Ringkasan Bab 2"
                required
              />
            </label>

            <label className="field span-2">
              <span>Deskripsi</span>
              <textarea
                name="description"
                value={form.description}
                onChange={updateField}
                rows={3}
                placeholder="Penjelasan singkat materi"
              />
            </label>

            <label className="field span-2">
              <span>Link file (opsional)</span>
              <input
                name="fileUrl"
                value={form.fileUrl}
                onChange={updateField}
                placeholder="https://…"
              />
            </label>

            <label className="field span-2">
              <span>Upload file (opsional, maks 20 MB)</span>
              <input
                type="file"
                ref={fileInput}
                onChange={(event) =>
                  setFile(event.target.files?.[0] || null)
                }
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Menyimpan…" : "Simpan materi"}
            </button>
          </div>
        </form>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar materi</h3>
          <span className="badge">{materials.length} materi</span>
        </div>

        {materials.length === 0 ? (
          <p className="muted">Belum ada materi.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Judul</th>
                  <th>Mapel</th>
                  <th>Kelas</th>
                  <th>Guru</th>
                  <th>Dibuat</th>
                  <th>File</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((material) => (
                  <tr key={material.id}>
                    <td>
                      <strong>{material.title}</strong>
                      {material.description && (
                        <small className="cell-sub">
                          {material.description}
                        </small>
                      )}
                    </td>
                    <td>{material.teaching?.subject?.name}</td>
                    <td>{material.teaching?.class?.name}</td>
                    <td>{material.teaching?.teacher?.user?.name}</td>
                    <td>{formatDate(material.createdAt)}</td>
                    <td>
                      {material.fileUrl ? (
                        <a
                          className="link"
                          href={material.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Buka
                        </a>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
