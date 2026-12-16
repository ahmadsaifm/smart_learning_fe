import { useEffect, useState } from "react";
import { api } from "../api";

const emptyForm = { teacherId: "", subjectId: "", classId: "" };

export default function Teachings() {
  const [teachings, setTeachings] = useState([]);
  const [users, setUsers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [teachingList, userList, subjectList, classList] =
        await Promise.all([
          api.teachings(),
          api.users(),
          api.subjects(),
          api.classes(),
        ]);

      setTeachings(teachingList);
      setUsers(userList);
      setSubjects(subjectList);
      setClasses(classList);
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEdit(teaching) {
    setError("");
    setNotice("");
    setEditingId(teaching.id);
    setForm({
      teacherId: teaching.teacher?.id || "",
      subjectId: teaching.subject?.id || "",
      classId: teaching.class?.id || "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    try {
      if (editingId) {
        await api.updateTeaching(editingId, form);
        setNotice("Pengajaran berhasil diperbarui.");
      } else {
        await api.createTeaching(form);
        setNotice("Pengajaran berhasil ditambahkan.");
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(teaching) {
    const confirmed = window.confirm(
      `Hapus pengajaran ${teaching.subject?.name} - ${teaching.class?.name}?`,
    );

    if (!confirmed) return;

    try {
      await api.deleteTeaching(teaching.id);
      setNotice("Pengajaran dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const teachers = users.filter((user) => user.role === "teacher");

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Pengajaran</h2>
          <p className="muted">
            Pasangkan guru, mata pelajaran, dan kelas.
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <form className="panel" onSubmit={handleSubmit}>
        <h3 className="panel-title">
          {editingId ? "Ubah pengajaran" : "Tambah pengajaran"}
        </h3>

        <div className="form-grid">
          <label className="field">
            <span>Guru</span>
            <select
              name="teacherId"
              value={form.teacherId}
              onChange={updateField}
              required
            >
              <option value="">Pilih guru</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.teacher?.id}>
                  {teacher.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Mata pelajaran</span>
            <select
              name="subjectId"
              value={form.subjectId}
              onChange={updateField}
              required
            >
              <option value="">Pilih mapel</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>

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
          <button type="submit" className="btn primary">
            {editingId ? "Simpan perubahan" : "Simpan pengajaran"}
          </button>
        </div>
      </form>

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar pengajaran</h3>
          <span className="badge">{teachings.length} data</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Guru</th>
                <th>Mata pelajaran</th>
                <th>Kelas</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {teachings.map((teaching) => (
                <tr key={teaching.id}>
                  <td>
                    <strong>{teaching.teacher?.user?.name}</strong>
                  </td>
                  <td>{teaching.subject?.name}</td>
                  <td>{teaching.class?.name}</td>
                  <td className="cell-action">
                    <button
                      type="button"
                      className="btn small"
                      onClick={() => startEdit(teaching)}
                    >
                      Ubah
                    </button>{" "}
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={() => handleDelete(teaching)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {teachings.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    Belum ada pengajaran.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
