import { useEffect, useState } from "react";
import { api, formatDate } from "../api";
import { useAuth } from "../auth";
import Modal from "../components/Modal";

const emptyForm = {
  date: new Date().toISOString().slice(0, 10),
  topic: "",
  activity: "",
  note: "",
};

export default function Journal() {
  const { user } = useAuth();

  const [teachings, setTeachings] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [journals, setJournals] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadTeachings();
  }, []);

  useEffect(() => {
    if (teachingId) loadJournals();
  }, [teachingId]);

  async function loadTeachings() {
    try {
      const list = await api.teachings();

      setTeachings(
        user.role === "teacher"
          ? list.filter((item) => item.teacher?.userId === user.id)
          : list,
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadJournals() {
    setError("");
    setNotice("");

    try {
      setJournals(await api.journals(teachingId));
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
      await api.createJournal({ teachingId, ...form });
      setForm({ ...emptyForm, date: form.date });
      setShowForm(false);
      setNotice("Jurnal berhasil disimpan.");
      await loadJournals();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(journal) {
    const confirmed = window.confirm(`Hapus jurnal "${journal.topic}"?`);

    if (!confirmed) return;

    try {
      await api.deleteJournal(journal.id);
      setNotice("Jurnal dihapus.");
      await loadJournals();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredJournals = journals.filter((journal) => {
    if (!query) return true;

    return [journal.topic, journal.activity, journal.note]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  function openCreate() {
    setError("");
    setNotice("");
    setForm({ ...emptyForm, date: form.date });
    setShowForm(true);
  }

  function closeForm() {
    setForm({ ...emptyForm, date: form.date });
    setShowForm(false);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Jurnal Mengajar</h2>
          <p className="muted">
            Catat topik dan kegiatan pembelajaran per pertemuan
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <section className="panel">
        <label className="field">
          <span>Pengajaran</span>
          <select
            value={teachingId}
            onChange={(event) => setTeachingId(event.target.value)}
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
      </section>

      {teachingId && (
        <>
          {showForm && (
            <Modal title="Tambah jurnal" onClose={closeForm} wide>
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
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
                <span>Topik</span>
                <input
                  name="topic"
                  value={form.topic}
                  onChange={updateField}
                  placeholder="Contoh: Persamaan linear"
                  required
                />
              </label>

              <label className="field">
                <span>Kegiatan</span>
                <input
                  name="activity"
                  value={form.activity}
                  onChange={updateField}
                  placeholder="Contoh: Diskusi kelompok"
                />
              </label>

              <label className="field">
                <span>Catatan</span>
                <input
                  name="note"
                  value={form.note}
                  onChange={updateField}
                  placeholder="Opsional"
                />
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "Menyimpan…" : "Simpan jurnal"}
              </button>
            </div>
              </form>
            </Modal>
          )}

          <section className="panel">
            <div className="panel-head">
              <h3>Daftar jurnal</h3>
              <div className="head-badges">
                <span className="badge">{filteredJournals.length} catatan</span>
                <button
                  type="button"
                  className="btn small primary"
                  onClick={openCreate}
                >
                  Tambah jurnal
                </button>
              </div>
            </div>

            <div className="filter-bar">
              <input
                className="filter-input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari topik atau kegiatan"
                aria-label="Cari jurnal"
              />
            </div>

            {journals.length === 0 ? (
              <p className="muted">Belum ada jurnal.</p>
            ) : filteredJournals.length === 0 ? (
              <p className="muted">Tidak ada jurnal yang sesuai pencarian.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Topik</th>
                      <th>Kegiatan</th>
                      <th>Catatan</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredJournals.map((journal) => (
                      <tr key={journal.id}>
                        <td>{formatDate(journal.date)}</td>
                        <td>
                          <strong>{journal.topic}</strong>
                        </td>
                        <td>{journal.activity || "-"}</td>
                        <td>{journal.note || "-"}</td>
                        <td className="cell-action">
                          <button
                            type="button"
                            className="btn small danger"
                            onClick={() => handleDelete(journal)}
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
        </>
      )}
    </div>
  );
}
