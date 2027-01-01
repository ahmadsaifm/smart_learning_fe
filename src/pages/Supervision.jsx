import { useEffect, useState } from "react";
import { api, roleLabel } from "../api";
import { useAuth } from "../auth";
import Modal from "../components/Modal";

const INITIAL_FORM = {
  targetUserId: "",
  title: "",
  date: new Date().toISOString().slice(0, 10),
  findings: "",
  followUp: "",
};

const STATUS_LABELS = {
  submitted: "Diajukan",
  in_progress: "Tindak lanjut",
  done: "Selesai",
};

const STATUS_OPTIONS = [
  { value: "submitted", label: "Diajukan" },
  { value: "in_progress", label: "Tindak lanjut" },
  { value: "done", label: "Selesai" },
];

function statusClass(status) {
  if (status === "done") return "student";
  if (status === "in_progress") return "admin";
  return "teacher";
}

export default function Supervision() {
  const { user } = useAuth();
  const canCreate = user.role !== "student";

  const [supervisions, setSupervisions] = useState([]);
  const [targets, setTargets] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [supervisionList, targetList] = await Promise.all([
        api.supervisions(),
        loadTargets(),
      ]);

      setSupervisions(supervisionList);
      setTargets(targetList);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadTargets() {
    if (user.role === "admin") {
      const users = await api.users();

      return users
        .filter((item) => item.id !== user.id)
        .map((item) => ({
          id: item.id,
          label: `${item.name} (${roleLabel(item.role)})`,
        }));
    }

    if (user.role === "teacher") {
      const students = await api.students();

      return students
        .filter((student) => Boolean(student.user?.id))
        .map((student) => ({
          id: student.user.id,
          label: `${student.user.name} (Siswa${
            student.class?.name ? ` - ${student.class.name}` : ""
          })`,
        }));
    }

    return [];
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
      await api.createSupervision(form);
      setForm(INITIAL_FORM);
      setShowForm(false);
      setNotice("Pengawasan berhasil dibuat.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(supervision, status) {
    setError("");
    setNotice("");

    try {
      await api.updateSupervision(supervision.id, { status });
      setNotice("Status pengawasan diperbarui.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(supervision) {
    const confirmed = window.confirm(
      `Hapus pengawasan "${supervision.title}"?`,
    );

    if (!confirmed) return;

    try {
      await api.deleteSupervision(supervision.id);
      setNotice("Pengawasan dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function canManage(supervision) {
    return (
      user.role === "admin" || supervision.supervisor?.id === user.id
    );
  }

  const query = search.trim().toLowerCase();
  const filteredSupervisions = supervisions.filter((supervision) => {
    if (statusFilter && supervision.status !== statusFilter) return false;
    if (!query) return true;

    return [
      supervision.title,
      supervision.supervisor?.name,
      supervision.target?.name,
      supervision.findings,
      supervision.followUp,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  function openCreate() {
    setError("");
    setNotice("");
    setForm(INITIAL_FORM);
    setShowForm(true);
  }

  function closeForm() {
    setForm(INITIAL_FORM);
    setShowForm(false);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Pengawasan</h2>
          <p className="muted">
            Catatan pengawasan berjenjang: admin dapat mengawasi semua peran,
            guru mengawasi siswa
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {canCreate && showForm && (
        <Modal title="Tambah pengawasan" onClose={closeForm} wide>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
          <label className="field">
            <span>Target</span>
              <select
                name="targetUserId"
                value={form.targetUserId}
                onChange={updateField}
                required
              >
                <option value="">Pilih target</option>
                {targets.map((target) => (
                  <option key={target.id} value={target.id}>
                    {target.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Tanggal</span>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={updateField}
                required
              />
            </label>

            <label className="field span-2">
              <span>Judul</span>
              <input
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="Contoh: Supervisi RPP minggu 2"
                required
              />
            </label>

            <label className="field span-2">
              <span>Temuan</span>
              <textarea
                name="findings"
                value={form.findings}
                onChange={updateField}
                rows={2}
                placeholder="Hasil pengamatan"
              />
            </label>

            <label className="field span-2">
              <span>Tindak lanjut</span>
              <textarea
                name="followUp"
                value={form.followUp}
                onChange={updateField}
                rows={2}
                placeholder="Rencana perbaikan"
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Menyimpan…" : "Simpan pengawasan"}
            </button>
          </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar pengawasan</h3>
          <div className="head-badges">
            <span className="badge">{filteredSupervisions.length} catatan</span>
            {canCreate && (
              <button
                type="button"
                className="btn small primary"
                onClick={openCreate}
              >
                Tambah pengawasan
              </button>
            )}
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul atau nama"
            aria-label="Cari pengawasan"
          />

          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status pengawasan"
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {supervisions.length === 0 ? (
          <p className="muted">Belum ada catatan pengawasan.</p>
        ) : filteredSupervisions.length === 0 ? (
          <p className="muted">Tidak ada pengawasan yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pengawas</th>
                  <th>Target</th>
                  <th>Judul</th>
                  <th>Tanggal</th>
                  <th>Temuan</th>
                  <th>Tindak lanjut</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredSupervisions.map((supervision) => (
                  <tr key={supervision.id}>
                    <td>
                      <strong>{supervision.supervisor?.name}</strong>
                      <small className="cell-sub">
                        {roleLabel(supervision.supervisor?.role)}
                      </small>
                    </td>
                    <td>
                      <strong>{supervision.target?.name}</strong>
                      <small className="cell-sub">
                        {roleLabel(supervision.target?.role)}
                      </small>
                    </td>
                    <td>
                      <strong>{supervision.title}</strong>
                    </td>
                    <td>{supervision.date?.slice(0, 10)}</td>
                    <td>{supervision.findings || "-"}</td>
                    <td>{supervision.followUp || "-"}</td>
                    <td>
                      {canManage(supervision) ? (
                        <select
                          className="table-select"
                          value={supervision.status}
                          onChange={(event) =>
                            changeStatus(supervision, event.target.value)
                          }
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`role-pill ${statusClass(supervision.status)}`}
                        >
                          {STATUS_LABELS[supervision.status]}
                        </span>
                      )}
                    </td>
                    <td className="cell-action">
                      {canManage(supervision) && (
                        <button
                          type="button"
                          className="btn small danger"
                          onClick={() => handleDelete(supervision)}
                        >
                          Hapus
                        </button>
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
