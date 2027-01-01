import { useEffect, useState } from "react";
import { api, positionLabel } from "../api";
import Modal from "../components/Modal";

const POSITIONS = [
  "guru",
  "wali_kelas",
  "bp_bk",
  "kesiswaan",
  "kurikulum",
  "sarpras",
  "kepala_program",
];

const emptyForm = {
  userId: "",
  position: "wali_kelas",
  periodId: "",
  classId: "",
};

export default function Positions() {
  const [assignments, setAssignments] = useState([]);
  const [users, setUsers] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [positionFilter, setPositionFilter] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [assignmentList, userList, periodList, classList] =
        await Promise.all([
          api.staffAssignments(),
          api.users(),
          api.periods(),
          api.classes(),
        ]);

      setAssignments(assignmentList);
      setUsers(userList.filter((user) => user.role === "teacher"));
      setPeriods(periodList);
      setClasses(classList);
      setForm((current) => ({
        ...current,
        periodId:
          current.periodId ||
          periodList.find((period) => period.isActive)?.id ||
          "",
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "position" && value !== "wali_kelas"
        ? { classId: "" }
        : {}),
    }));
  }

  function startEdit(assignment) {
    setError("");
    setNotice("");
    setEditingId(assignment.id);
    setForm({
      userId: assignment.user?.id || "",
      position: assignment.position,
      periodId: assignment.periodId || "",
      classId: assignment.class?.id || "",
    });
    setShowForm(true);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      periodId: periods.find((period) => period.isActive)?.id || "",
    });
    setShowForm(false);
  }

  function openCreate() {
    setError("");
    setNotice("");
    setEditingId(null);
    setForm({
      ...emptyForm,
      periodId: periods.find((period) => period.isActive)?.id || "",
    });
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const payload = {
        userId: form.userId,
        position: form.position,
        periodId: form.periodId,
      };

      if (form.position === "wali_kelas") {
        payload.classId = form.classId;
      }

      if (editingId) {
        await api.updateStaffAssignment(editingId, payload);
        setNotice("Jabatan berhasil diperbarui.");
      } else {
        await api.createStaffAssignment(payload);
        setNotice("Jabatan berhasil ditetapkan.");
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(assignment) {
    const confirmed = window.confirm(
      `Hapus jabatan ${positionLabel(assignment.position)} untuk ${assignment.user?.name}?`,
    );

    if (!confirmed) return;

    try {
      await api.deleteStaffAssignment(assignment.id);
      setNotice("Jabatan dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredAssignments = assignments.filter((assignment) => {
    if (positionFilter && assignment.position !== positionFilter) {
      return false;
    }

    if (!query) return true;

    return [
      assignment.user?.name,
      assignment.user?.email,
      positionLabel(assignment.position),
      assignment.class?.name,
      assignment.period?.name,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Jabatan</h2>
          <p className="muted">
            Tetapkan jabatan guru (guru mapel, wali kelas, wakasek bidang, dan
            kepala program) per tahun ajaran
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {showForm && (
        <Modal
          title={editingId ? "Ubah jabatan" : "Tambah jabatan"}
          onClose={cancelEdit}
          wide
        >
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
          <label className="field">
            <span>Guru</span>
            <select
              name="userId"
              value={form.userId}
              onChange={updateField}
              required
            >
              <option value="">Pilih guru</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Jabatan</span>
            <select
              name="position"
              value={form.position}
              onChange={updateField}
              required
            >
              {POSITIONS.map((position) => (
                <option key={position} value={position}>
                  {positionLabel(position)}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Tahun ajaran</span>
            <select
              name="periodId"
              value={form.periodId}
              onChange={updateField}
              required
            >
              <option value="">Pilih tahun ajaran</option>
              {periods.map((period) => (
                <option key={period.id} value={period.id}>
                  {period.name}
                </option>
              ))}
            </select>
          </label>

          {form.position === "wali_kelas" && (
            <label className="field">
              <span>Kelas</span>
              <select
                name="classId"
                value={form.classId}
                onChange={updateField}
                required
              >
                <option value="">Pilih kelas</option>
                {classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="form-actions">
          {editingId && (
            <button
              type="button"
              className="btn ghost"
              onClick={cancelEdit}
            >
              Batal
            </button>
          )}
          <button type="submit" className="btn primary" disabled={saving}>
            {saving
              ? "Menyimpan…"
              : editingId
                ? "Simpan perubahan"
                : "Simpan jabatan"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar jabatan</h3>
          <div className="head-badges">
            <span className="badge">{filteredAssignments.length} penugasan</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Tambah jabatan
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari pengguna atau kelas"
            aria-label="Cari jabatan"
          />

          <select
            className="filter-input"
            value={positionFilter}
            onChange={(event) => setPositionFilter(event.target.value)}
            aria-label="Filter jabatan"
          >
            <option value="">Semua jabatan</option>
            {POSITIONS.map((position) => (
              <option key={position} value={position}>
                {positionLabel(position)}
              </option>
            ))}
          </select>
        </div>

        {assignments.length === 0 ? (
          <p className="muted">Belum ada penugasan jabatan.</p>
        ) : filteredAssignments.length === 0 ? (
          <p className="muted">Tidak ada penugasan yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Jabatan</th>
                  <th>Kelas</th>
                  <th>Tahun ajaran</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.map((assignment) => (
                  <tr key={assignment.id}>
                    <td>
                      <strong>{assignment.user?.name}</strong>
                      <small className="cell-sub">{assignment.user?.email}</small>
                    </td>
                    <td>
                      <span className="role-pill teacher">
                        {positionLabel(assignment.position)}
                      </span>
                    </td>
                    <td>{assignment.class?.name || "-"}</td>
                    <td>{assignment.period?.name}</td>
                    <td className="cell-action">
                      <button
                        type="button"
                        className="btn small"
                        onClick={() => startEdit(assignment)}
                      >
                        Ubah
                      </button>{" "}
                      <button
                        type="button"
                        className="btn small danger"
                        onClick={() => handleDelete(assignment)}
                      >
                        Hapus
                      </button>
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
