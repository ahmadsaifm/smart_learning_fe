import { useEffect, useState } from "react";
import { api } from "../api";
import Modal from "../components/Modal";

export default function MasterData() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [classSearch, setClassSearch] = useState("");
  const [subjectSearch, setSubjectSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [formValue, setFormValue] = useState("");
  const [saving, setSaving] = useState(false);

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

  function openCreate(kind) {
    setError("");
    setNotice("");
    setModal({ kind, id: null });
    setFormValue("");
  }

  function openEdit(kind, item) {
    setError("");
    setNotice("");
    setModal({ kind, id: item.id });
    setFormValue(item.name);
  }

  function closeModal() {
    setModal(null);
    setFormValue("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!modal) return;

    setError("");
    setSaving(true);

    try {
      if (modal.kind === "class") {
        if (modal.id) {
          await api.updateClass(modal.id, formValue);
          setNotice("Kelas berhasil diperbarui.");
        } else {
          await api.createClass(formValue);
          setNotice("Kelas berhasil ditambahkan.");
        }
      } else if (modal.id) {
        await api.updateSubject(modal.id, formValue);
        setNotice("Mata pelajaran berhasil diperbarui.");
      } else {
        await api.createSubject(formValue);
        setNotice("Mata pelajaran berhasil ditambahkan.");
      }

      closeModal();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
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
    return (
      <li key={item.id}>
        <span>{item.name}</span>
        <span className="row-actions">
          <button
            type="button"
            className="btn small"
            onClick={() => openEdit(kind, item)}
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

  const modalTitle = modal
    ? `${modal.id ? "Ubah" : "Tambah"} ${
        modal.kind === "class" ? "kelas" : "mata pelajaran"
      }`
    : "";

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Kelas &amp; Mapel</h2>
          <p className="muted">
            Data dasar yang dipakai untuk pengajaran dan tugas
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <div className="split-grid">
        <section className="panel">
          <div className="panel-head">
            <h3>Kelas</h3>
            <button
              type="button"
              className="btn small primary"
              onClick={() => openCreate("class")}
            >
              Tambah kelas
            </button>
          </div>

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
          <div className="panel-head">
            <h3>Mata pelajaran</h3>
            <button
              type="button"
              className="btn small primary"
              onClick={() => openCreate("subject")}
            >
              Tambah mapel
            </button>
          </div>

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

      {modal && (
        <Modal title={modalTitle} onClose={closeModal}>
          {error && <div className="alert error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label className="field">
              <span>
                {modal.kind === "class" ? "Nama kelas" : "Nama mata pelajaran"}
              </span>
              <input
                value={formValue}
                onChange={(event) => setFormValue(event.target.value)}
                placeholder={
                  modal.kind === "class"
                    ? "Contoh: XI IPA 1"
                    : "Contoh: Matematika"
                }
                required
              />
            </label>

            <div className="form-actions">
              <button type="submit" className="btn primary" disabled={saving}>
                {saving
                  ? "Menyimpan…"
                  : modal.id
                    ? "Simpan perubahan"
                    : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
