import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate } from "../api";
import { useAuth } from "../auth";
import CalendarPanel from "../components/CalendarPanel";
import { currentMonth, localDateKey } from "../components/Calendar";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

const emptyForm = {
  teachingId: "",
  title: "",
  description: "",
  fileUrl: "",
  deadline: "",
  type: "file",
};

function toLocalInput(value) {
  const date = new Date(value);
  const pad = (number) => String(number).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function Assignments() {
  const { user } = useAuth();
  const canCreate = user.role !== "student";

  const [assignments, setAssignments] = useState([]);
  const [teachings, setTeachings] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [assignmentList, teachingList, submissionList] = await Promise.all([
        api.assignments(),
        canCreate ? api.teachings() : Promise.resolve([]),
        user.role === "student" ? api.mySubmissions() : Promise.resolve([]),
      ]);

      setAssignments(assignmentList);
      setMySubmissions(submissionList);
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

  function renderStudentStatus(assignmentId) {
    const submission = mySubmissions.find(
      (item) => item.assignmentId === assignmentId,
    );

    if (!submission) {
      return <span className="role-pill danger">Belum dikumpulkan</span>;
    }

    const scoreText =
      submission.score === null || submission.score === undefined
        ? "Belum dinilai"
        : `Nilai ${submission.score}`;

    return (
      <>
        <span className="role-pill student">Sudah dikumpulkan</span>
        <small className="cell-sub">{scoreText}</small>
      </>
    );
  }

  function canManage(assignment) {
    return (
      user.role === "admin" ||
      (user.role === "teacher" &&
        assignment.teaching?.teacher?.userId === user.id)
    );
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEdit(assignment) {
    setError("");
    setNotice("");
    setEditingId(assignment.id);
    setForm({
      teachingId: assignment.teaching?.id || "",
      title: assignment.title || "",
      description: assignment.description || "",
      fileUrl: assignment.fileUrl || "",
      deadline: assignment.deadline ? toLocalInput(assignment.deadline) : "",
      type: assignment.type || "file",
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
      const payload = {
        teachingId: form.teachingId,
        title: form.title,
        description: form.description,
        fileUrl: form.fileUrl,
        deadline: new Date(form.deadline).toISOString(),
        type: form.type,
      };

      if (editingId) {
        await api.updateAssignment(editingId, payload);
        setNotice("Tugas berhasil diperbarui.");
      } else {
        await api.createAssignment(payload);
        setNotice("Tugas berhasil dibuat.");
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
      `Hapus tugas ${assignment.title}? Pengumpulan siswa juga akan terhapus.`,
    );

    if (!confirmed) return;

    try {
      await api.deleteAssignment(assignment.id);
      setNotice("Tugas dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const classOptions = [
    ...new Set(
      assignments.map((item) => item.teaching?.class?.name).filter(Boolean),
    ),
  ];
  const subjectOptions = [
    ...new Set(
      assignments.map((item) => item.teaching?.subject?.name).filter(Boolean),
    ),
  ];
  const deadlineCounts = assignments.reduce((accumulator, item) => {
    const key = localDateKey(item.deadline);

    if (!key) return accumulator;

    accumulator[key] = (accumulator[key] || 0) + 1;

    return accumulator;
  }, {});
  const calendarMarks = Object.fromEntries(
    Object.entries(deadlineCounts).map(([key, count]) => [
      key,
      [{ tone: "accent", label: "Deadline", count }],
    ]),
  );
  const filteredAssignments = assignments.filter((assignment) => {
    if (dateFilter && localDateKey(assignment.deadline) !== dateFilter) {
      return false;
    }

    if (classFilter && assignment.teaching?.class?.name !== classFilter) {
      return false;
    }

    if (
      subjectFilter &&
      assignment.teaching?.subject?.name !== subjectFilter
    ) {
      return false;
    }

    if (!query) return true;

    return [
      assignment.title,
      assignment.description,
      assignment.teaching?.subject?.name,
      assignment.teaching?.class?.name,
      assignment.teaching?.teacher?.user?.name,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAssignments.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const visibleAssignments = filteredAssignments.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Daftar Tugas</h2>
          <p className="muted">
            {canCreate
              ? "Buat tugas baru dan pantau pengumpulan siswa"
              : "Lihat tugas yang diberikan guru dan kumpulkan sebelum deadline"}
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <div className="side-layout">
        <CalendarPanel
          className="calendar-side"
          title="Kalender tugas"
          badge={dateFilter ? undefined : month}
          action={
            dateFilter ? (
              <button
                type="button"
                className="btn small"
                onClick={() => setDateFilter("")}
              >
                Semua tanggal
              </button>
            ) : null
          }
          month={month}
          onMonthChange={setMonth}
          selectedDate={dateFilter}
          onSelectDate={(value) =>
            setDateFilter((previous) => (previous === value ? "" : value))
          }
          marks={calendarMarks}
          legend={[{ tone: "accent", label: "Deadline tugas" }]}
        />

        <div className="stack side-main">
      {canCreate && showForm && (
        <Modal
          title={editingId ? "Ubah tugas" : "Buat tugas"}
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
                disabled={Boolean(editingId)}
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
                placeholder="Contoh: Latihan Bab 3"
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
                placeholder="Instruksi pengerjaan"
              />
            </label>

            <label className="field">
              <span>Tipe tugas</span>
              <select
                name="type"
                value={form.type}
                onChange={updateField}
              >
                <option value="file">File / upload jawaban</option>
                <option value="test">Tes / soal online</option>
              </select>
            </label>

            <label className="field">
              <span>Link file (opsional)</span>
              <input
                name="fileUrl"
                value={form.fileUrl}
                onChange={updateField}
                placeholder="https://…"
              />
            </label>

            <label className="field">
              <span>Deadline</span>
              <input
                type="datetime-local"
                name="deadline"
                value={form.deadline}
                onChange={updateField}
                required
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
                  : "Simpan tugas"}
            </button>
          </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Semua tugas</h3>
          <div className="head-badges">
            <span className="badge">{filteredAssignments.length} tugas</span>
            {canCreate && (
              <button
                type="button"
                className="btn small primary"
                onClick={openCreate}
              >
                Buat tugas
              </button>
            )}
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul tugas"
            aria-label="Cari tugas"
          />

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

          <select
            className="filter-input"
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
            aria-label="Filter mata pelajaran"
          >
            <option value="">Semua mapel</option>
            {subjectOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {assignments.length === 0 ? (
          <p className="muted">Belum ada tugas.</p>
        ) : filteredAssignments.length === 0 ? (
          <p className="muted">Tidak ada tugas yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Judul</th>
                  <th>Mapel</th>
                  <th>Kelas</th>
                  <th>Guru</th>
                  <th>Deadline</th>
                  {user.role === "student" && <th>Status</th>}
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleAssignments.map((assignment) => (
                  <tr key={assignment.id}>
                    <td>
                      <strong>{assignment.title}</strong>
                      {assignment.description && (
                        <small className="cell-sub">
                          {assignment.description}
                        </small>
                      )}
                    </td>
                    <td>{assignment.teaching?.subject?.name}</td>
                    <td>{assignment.teaching?.class?.name}</td>
                    <td>{assignment.teaching?.teacher?.user?.name}</td>
                    <td>{formatDate(assignment.deadline)}</td>
                    {user.role === "student" && (
                      <td>{renderStudentStatus(assignment.id)}</td>
                    )}
                    <td className="cell-action">
                      <Link
                        className="btn small"
                        to={`/assignments/${assignment.id}`}
                      >
                        Detail
                      </Link>{" "}
                      {canManage(assignment) && (
                        <>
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
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={safePage}
          pageCount={totalPages}
          total={filteredAssignments.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>
        </div>
      </div>
    </div>
  );
}
