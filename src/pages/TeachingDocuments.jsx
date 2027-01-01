import { useEffect, useRef, useState } from "react";
import { api, formatDate, uploadFile } from "../api";
import { useAuth } from "../auth";
import Modal from "../components/Modal";

const DOC_TYPES = [
  { value: "rpp", label: "RPP" },
  { value: "modul", label: "Modul Ajar" },
  { value: "silabus", label: "Silabus" },
  { value: "lainnya", label: "Lainnya" },
];

const STATUS_LABELS = {
  draft: "Draft",
  submitted: "Diajukan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

const STATUS_PILL = {
  draft: "admin",
  submitted: "teacher",
  approved: "student",
  rejected: "danger",
};

const emptyForm = {
  teachingId: "",
  title: "",
  type: "rpp",
  fileUrl: "",
  status: "submitted",
};

function typeLabel(value) {
  return DOC_TYPES.find((item) => item.value === value)?.label || value;
}

export default function TeachingDocuments() {
  const { user } = useAuth();
  const canVerify =
    user.role === "admin" || user.positions?.includes("kurikulum");

  const [documents, setDocuments] = useState([]);
  const [teachings, setTeachings] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [teachingFilter, setTeachingFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [documentList, teachingList] = await Promise.all([
        api.teachingDocuments(),
        api.teachings(),
      ]);

      setDocuments(documentList);
      setTeachings(
        user.role === "teacher" && !canVerify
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

  function startEdit(document) {
    setError("");
    setNotice("");
    setEditingId(document.id);
    setForm({
      teachingId: document.teachingId,
      title: document.title || "",
      type: document.type || "rpp",
      fileUrl: document.fileUrl || "",
      status: document.status || "submitted",
    });
    setFile(null);
    setShowForm(true);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setFile(null);

    if (fileInput.current) fileInput.current.value = "";

    setShowForm(false);
  }

  function openCreate() {
    setError("");
    setNotice("");
    setEditingId(null);
    setForm(emptyForm);
    setFile(null);

    if (fileInput.current) fileInput.current.value = "";

    setShowForm(true);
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

      if (editingId) {
        await api.updateTeachingDocument(editingId, {
          teachingId: form.teachingId,
          title: form.title,
          type: form.type,
          fileUrl,
          ...(canVerify ? { status: form.status } : {}),
        });
        setNotice("Dokumen pembelajaran diperbarui.");
      } else {
        await api.createTeachingDocument({
          teachingId: form.teachingId,
          title: form.title,
          type: form.type,
          fileUrl,
        });
        setNotice("Dokumen pembelajaran ditambahkan.");
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(document) {
    const confirmed = window.confirm(
      `Hapus dokumen ${document.title}?`,
    );

    if (!confirmed) return;

    try {
      await api.deleteTeachingDocument(document.id);
      setNotice("Dokumen pembelajaran dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const teachingOptions = [
    ...new Map(
      documents
        .filter((document) => document.teaching)
        .map((document) => [
          document.teachingId,
          `${document.teaching.subject?.name} · ${document.teaching.class?.name} · ${document.teaching.teacher?.user?.name}`,
        ]),
    ).entries(),
  ];
  const filteredDocuments = documents.filter((document) => {
    if (teachingFilter && document.teachingId !== teachingFilter) return false;
    if (statusFilter && document.status !== statusFilter) return false;
    if (typeFilter && document.type !== typeFilter) return false;
    if (!query) return true;

    return [
      document.title,
      typeLabel(document.type),
      document.teaching?.subject?.name,
      document.teaching?.class?.name,
      document.teaching?.teacher?.user?.name,
      STATUS_LABELS[document.status],
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Administrasi Pembelajaran</h2>
          <p className="muted">
            {canVerify
              ? "Pantau dan verifikasi dokumen RPP/modul ajar guru"
              : "Unggah RPP/modul ajar untuk pengajaran yang Anda ampu"}
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {showForm && (
        <Modal
          title={editingId ? "Ubah dokumen" : "Tambah dokumen"}
          onClose={cancelEdit}
          wide
        >
          <form onSubmit={handleSubmit}>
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
            <span>Judul dokumen</span>
            <input
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="Contoh: RPP Persamaan Linear"
              required
            />
          </label>

          <label className="field">
            <span>Jenis</span>
            <select name="type" value={form.type} onChange={updateField}>
              {DOC_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          {editingId && canVerify && (
            <label className="field">
              <span>Status verifikasi</span>
              <select
                name="status"
                value={form.status}
                onChange={updateField}
              >
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}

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
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="form-actions">
          {editingId && (
            <button
              type="button"
              className="btn ghost"
              onClick={cancelEdit}
              style={{ marginRight: 8 }}
            >
              Batal
            </button>
          )}
          <button type="submit" className="btn primary" disabled={saving}>
            {saving
              ? "Menyimpan…"
              : editingId
                ? "Simpan perubahan"
                : "Simpan dokumen"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar dokumen pembelajaran</h3>
          <div className="head-badges">
            <span className="badge">{filteredDocuments.length} dokumen</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Tambah dokumen
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul atau guru"
            aria-label="Cari dokumen pembelajaran"
          />

          <select
            className="filter-input"
            value={teachingFilter}
            onChange={(event) => setTeachingFilter(event.target.value)}
            aria-label="Filter pengajaran"
          >
            <option value="">Semua pengajaran</option>
            {teachingOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          <select
            className="filter-input"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label="Filter jenis dokumen"
          >
            <option value="">Semua jenis</option>
            {DOC_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status dokumen"
          >
            <option value="">Semua status</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {documents.length === 0 ? (
          <p className="muted">Belum ada dokumen pembelajaran.</p>
        ) : filteredDocuments.length === 0 ? (
          <p className="muted">Tidak ada dokumen yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Dokumen</th>
                  <th>Mapel</th>
                  <th>Kelas</th>
                  <th>Guru</th>
                  <th>Periode</th>
                  <th>Status</th>
                  <th>File</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredDocuments.map((document) => {
                  const canManage =
                    canVerify ||
                    document.teaching?.teacher?.user?.id === user.id;

                  return (
                    <tr key={document.id}>
                      <td>
                        <strong>{document.title}</strong>
                        <small className="cell-sub">
                          {typeLabel(document.type)}
                        </small>
                      </td>
                      <td>{document.teaching?.subject?.name}</td>
                      <td>{document.teaching?.class?.name}</td>
                      <td>{document.teaching?.teacher?.user?.name}</td>
                      <td>{document.period?.name || "-"}</td>
                      <td>
                        <span
                          className={`role-pill ${
                            STATUS_PILL[document.status] || "admin"
                          }`}
                        >
                          {STATUS_LABELS[document.status] || document.status}
                        </span>
                      </td>
                      <td>
                        {document.fileUrl ? (
                          <a
                            className="link"
                            href={document.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Buka
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="cell-action">
                        {canManage && (
                          <>
                            <button
                              type="button"
                              className="btn small"
                              onClick={() => startEdit(document)}
                            >
                              Ubah
                            </button>{" "}
                            <button
                              type="button"
                              className="btn small danger"
                              onClick={() => handleDelete(document)}
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
