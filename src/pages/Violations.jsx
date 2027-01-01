import { useEffect, useState } from "react";
import { api, formatDate } from "../api";
import { useAuth } from "../auth";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "reported", label: "Dilaporkan" },
  { value: "in_progress", label: "Ditindaklanjuti" },
  { value: "resolved", label: "Selesai" },
];

const STATUS_CLASS = {
  reported: "danger",
  in_progress: "teacher",
  resolved: "student",
};

function todayInput() {
  return new Date().toISOString().slice(0, 10);
}

const emptyForm = {
  studentId: "",
  category: "",
  description: "",
  points: 0,
  date: todayInput(),
  status: "reported",
  followUp: "",
  action: "",
};

export default function Violations() {
  const { user } = useAuth();
  const canManage =
    user.role === "admin" || user.positions?.includes("bp_bk");

  const [violations, setViolations] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [violationList, studentList] = await Promise.all([
        api.violations(),
        api.students(),
      ]);

      setViolations(violationList);
      setStudents(studentList);
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEdit(violation) {
    setError("");
    setNotice("");
    setEditingId(violation.id);
    setForm({
      studentId: violation.student?.id || "",
      category: violation.category || "",
      description: violation.description || "",
      points: violation.points ?? 0,
      date: violation.date ? violation.date.slice(0, 10) : todayInput(),
      status: violation.status || "reported",
      followUp: violation.followUp || "",
      action: violation.action || "",
    });
    setShowForm(true);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(false);
  }

  function openCreate() {
    setError("");
    setNotice("");
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      if (editingId) {
        await api.updateViolation(editingId, {
          category: form.category,
          description: form.description,
          points: Number(form.points) || 0,
          date: form.date,
          status: form.status,
          followUp: form.followUp,
          action: form.action,
        });
        setNotice("Pelanggaran berhasil diperbarui.");
      } else {
        await api.createViolation({
          studentId: form.studentId,
          category: form.category,
          description: form.description,
          points: Number(form.points) || 0,
          date: form.date,
        });
        setNotice("Pelanggaran berhasil dilaporkan.");
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(violation) {
    const confirmed = window.confirm("Hapus catatan pelanggaran ini?");
    if (!confirmed) return;

    try {
      await api.deleteViolation(violation.id);
      setNotice("Pelanggaran dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const classOptions = [
    ...new Set(
      violations.map((item) => item.student?.class?.name).filter(Boolean),
    ),
  ];
  const filteredViolations = violations.filter((violation) => {
    if (statusFilter && violation.status !== statusFilter) return false;

    if (
      classFilter &&
      violation.student?.class?.name !== classFilter
    ) {
      return false;
    }

    if (!query) return true;

    return [
      violation.student?.user?.name,
      violation.category,
      violation.description,
      violation.reportedBy?.name,
      violation.followUp,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredViolations.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const visibleViolations = filteredViolations.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Pelanggaran Siswa</h2>
          <p className="muted">
            Catat pelanggaran siswa; tindak lanjut dikelola BP/BK
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {showForm && (
        <Modal
          title={editingId ? "Ubah pelanggaran" : "Laporkan pelanggaran"}
          onClose={cancelEdit}
          wide
        >
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
          <label className="field">
            <span>Siswa</span>
            <select
              name="studentId"
              value={form.studentId}
              onChange={updateField}
              disabled={Boolean(editingId)}
              required
            >
              <option value="">Pilih siswa</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.user?.name} · {student.class?.name}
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

          <label className="field">
            <span>Kategori</span>
            <input
              name="category"
              value={form.category}
              onChange={updateField}
              placeholder="Contoh: Terlambat"
              required
            />
          </label>

          <label className="field">
            <span>Poin</span>
            <input
              type="number"
              name="points"
              min="0"
              value={form.points}
              onChange={updateField}
            />
          </label>

          <label className="field span-2">
            <span>Deskripsi</span>
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              rows={2}
              placeholder="Kejadian yang dicatat"
              required
            />
          </label>

          {editingId && canManage && (
            <>
              <label className="field">
                <span>Status</span>
                <select
                  name="status"
                  value={form.status}
                  onChange={updateField}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Tindakan</span>
                <input
                  name="action"
                  value={form.action}
                  onChange={updateField}
                  placeholder="Contoh: Konseling"
                />
              </label>

              <label className="field span-2">
                <span>Tindak lanjut</span>
                <textarea
                  name="followUp"
                  value={form.followUp}
                  onChange={updateField}
                  rows={2}
                  placeholder="Hasil pembinaan"
                />
              </label>
            </>
          )}
        </div>

        <div className="form-actions">
          {editingId && (
            <button type="button" className="btn ghost" onClick={cancelEdit}>
              Batal
            </button>
          )}
          <button type="submit" className="btn primary" disabled={saving}>
            {saving
              ? "Menyimpan…"
              : editingId
                ? "Simpan perubahan"
                : "Laporkan"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar pelanggaran</h3>
          <div className="head-badges">
            <span className="badge">{filteredViolations.length} catatan</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Laporkan pelanggaran
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari siswa atau kategori"
            aria-label="Cari pelanggaran"
          />

          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status pelanggaran"
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            className="filter-input"
            value={classFilter}
            onChange={(event) => setClassFilter(event.target.value)}
            aria-label="Filter kelas"
          >
            <option value="">Semua kelas</option>
            {classOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {violations.length === 0 ? (
          <p className="muted">Belum ada catatan pelanggaran.</p>
        ) : filteredViolations.length === 0 ? (
          <p className="muted">Tidak ada pelanggaran yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Siswa</th>
                  <th>Kategori</th>
                  <th>Poin</th>
                  <th>Status</th>
                  <th>Tindak lanjut</th>
                  <th>Pelapor</th>
                  {canManage && <th />}
                </tr>
              </thead>
              <tbody>
                {visibleViolations.map((violation) => (
                  <tr key={violation.id}>
                    <td>{formatDate(violation.date)}</td>
                    <td>
                      <strong>{violation.student?.user?.name}</strong>
                      <small className="cell-sub">
                        {violation.student?.class?.name}
                      </small>
                    </td>
                    <td>
                      <strong>{violation.category}</strong>
                      <small className="cell-sub">
                        {violation.description}
                      </small>
                    </td>
                    <td>{violation.points}</td>
                    <td>
                      <span
                        className={`role-pill ${STATUS_CLASS[violation.status]}`}
                      >
                        {STATUS_OPTIONS.find(
                          (option) => option.value === violation.status,
                        )?.label || violation.status}
                      </span>
                    </td>
                    <td>{violation.followUp || "-"}</td>
                    <td>{violation.reportedBy?.name}</td>
                    {canManage && (
                      <td className="cell-action">
                        <button
                          type="button"
                          className="btn small"
                          onClick={() => startEdit(violation)}
                        >
                          Ubah
                        </button>{" "}
                        <button
                          type="button"
                          className="btn small danger"
                          onClick={() => handleDelete(violation)}
                        >
                          Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={safePage}
          pageCount={totalPages}
          total={filteredViolations.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>
    </div>
  );
}
