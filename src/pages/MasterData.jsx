import { useEffect, useState } from "react";
import { api } from "../api";

export default function MasterData() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [className, setClassName] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [editingClass, setEditingClass] = useState(null);
  const [editingSubject, setEditingSubject] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [error, setError] = useState("");
  const [classSearch, setClassSearch] = useState("");
  const [subjectSearch, setSubjectSearch] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [classList, subjectList] = await Promise.all([
        api.classes(),
        api.subjects(),
      ]);

      setClasses(classList);
      setSubjects(subjectList);
    } catch (err) {
      setError(err.message);
    }
  }

  async function addClass(event) {
    event.preventDefault();
    setError("");

    try {
      await api.createClass(className);
      setClassName("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addSubject(event) {
    event.preventDefault();
    setError("");

    try {
      await api.createSubject(subjectName);
      setSubjectName("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(kind, item) {
    setError("");
    setEditValue(item.name);
    if (kind === "class") {
      setEditingClass(item.id);
      setEditingSubject(null);
    } else {
      setEditingSubject(item.id);
      setEditingClass(null);
    }
  }

  function cancelEdit() {
    setEditingClass(null);
    setEditingSubject(null);
    setEditValue("");
  }

  async function saveEdit(kind, id) {
    setError("");

    try {
      if (kind === "class") {
        await api.updateClass(id, editValue);
      } else {
        await api.updateSubject(id, editValue);
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(kind, item) {
    const confirmed = window.confirm(
      `Hapus ${kind === "class" ? "kelas" : "mapel"} ${item.name}?`,
    );

    if (!confirmed) return;

    try {
      if (kind === "class") {
        await api.deleteClass(item.id);
      } else {
        await api.deleteSubject(item.id);
      }

      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function renderRow(kind, item) {
    const editingId = kind === "class" ? editingClass : editingSubject;

    if (editingId === item.id) {
      return (
        <li key={item.id}>
          <form
            className="inline-edit"
            onSubmit={(event) => {
              event.preventDefault();
              saveEdit(kind, item.id);
            }}
          >
            <input
              className="inline-input"
              value={editValue}
              onChange={(event) => setEditValue(event.target.value)}
              required
            />
            <button type="submit" className="btn small primary">
              Simpan
            </button>
            <button type="button" className="btn small" onClick={cancelEdit}>
              Batal
            </button>
          </form>
        </li>
      );
    }

    return (
      <li key={item.id}>
        <span>{item.name}</span>
        <span className="row-actions">
          <button
            type="button"
            className="btn small"
            onClick={() => startEdit(kind, item)}
          >
            Ubah
          </button>
          <button
            type="button"
            className="btn small danger"
            onClick={() => remove(kind, item)}
          >
            Hapus
          </button>
        </span>
      </li>
    );
  }

  const classQuery = classSearch.trim().toLowerCase();
  const subjectQuery = subjectSearch.trim().toLowerCase();
  const filteredClasses = classes.filter((item) =>
    String(item.name || "").toLowerCase().includes(classQuery),
  );
  const filteredSubjects = subjects.filter((item) =>
    String(item.name || "").toLowerCase().includes(subjectQuery),
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Kelas & Mapel</h2>
          <p className="muted">
            Data dasar yang dipakai untuk pengajaran dan tugas
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="split-grid">
        <section className="panel">
          <h3 className="panel-title">Kelas</h3>

          <form className="inline-form" onSubmit={addClass}>
            <label className="field grow">
              <span>Nama kelas</span>
              <input
                value={className}
                onChange={(event) => setClassName(event.target.value)}
                placeholder="Contoh: XI IPA 1"
                required
              />
            </label>
            <button type="submit" className="btn primary">
              Tambah
            </button>
          </form>

          <div className="filter-bar">
            <input
              className="filter-input"
              value={classSearch}
              onChange={(event) => setClassSearch(event.target.value)}
              placeholder="Cari kelas"
              aria-label="Cari kelas"
            />
          </div>

          <ul className="simple-list">
            {filteredClasses.map((schoolClass) =>
              renderRow("class", schoolClass),
            )}
            {classes.length === 0 && <li className="muted">Belum ada kelas.</li>}
            {classes.length > 0 && filteredClasses.length === 0 && (
              <li className="muted">Tidak ada kelas yang cocok.</li>
            )}
          </ul>
        </section>

        <section className="panel">
          <h3 className="panel-title">Mata pelajaran</h3>

          <form className="inline-form" onSubmit={addSubject}>
            <label className="field grow">
              <span>Nama mapel</span>
              <input
                value={subjectName}
                onChange={(event) => setSubjectName(event.target.value)}
                placeholder="Contoh: Matematika"
                required
              />
            </label>
            <button type="submit" className="btn primary">
              Tambah
            </button>
          </form>

          <div className="filter-bar">
            <input
              className="filter-input"
              value={subjectSearch}
              onChange={(event) => setSubjectSearch(event.target.value)}
              placeholder="Cari mapel"
              aria-label="Cari mata pelajaran"
            />
          </div>

          <ul className="simple-list">
            {filteredSubjects.map((subject) => renderRow("subject", subject))}
            {subjects.length === 0 && (
              <li className="muted">Belum ada mapel.</li>
            )}
            {subjects.length > 0 && filteredSubjects.length === 0 && (
              <li className="muted">Tidak ada mapel yang cocok.</li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
