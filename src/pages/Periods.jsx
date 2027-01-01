import { useEffect, useState } from "react";
import { api, formatDate } from "../api";
import Modal from "../components/Modal";

const emptyForm = {
  name: "",
  startDate: "",
  endDate: "",
  isActive: false,
};

function toDateInput(value) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

export default function Periods() {
  const [periods, setPeriods] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setPeriods(await api.periods());
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      await api.createPeriod(form);
      setForm(emptyForm);
      setShowForm(false);
      setNotice("Tahun ajaran berhasil dibuat.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function activate(period) {
    setError("");
    setNotice("");

    try {
      await api.updatePeriod(period.id, {
        name: period.name,
        startDate: toDateInput(period.startDate),
        endDate: toDateInput(period.endDate),
        isActive: true,
      });
      setNotice(`Tahun ajaran ${period.name} diaktifkan.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(period) {
    const confirmed = window.confirm(`Hapus tahun ajaran ${period.name}?`);

    if (!confirmed) return;

    try {
      await api.deletePeriod(period.id);
      setNotice("Tahun ajaran dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredPeriods = periods.filter((period) =>
    String(period.name || "").toLowerCase().includes(query),
  );

  function openCreate() {
    setError("");
    setNotice("");
    setForm(emptyForm);
    setShowForm(true);
  }

  function closeForm() {
    setForm(emptyForm);
    setShowForm(false);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Tahun Ajaran</h2>
          <p className="muted">
            Periode aktif dipakai otomatis untuk tugas, absensi, dan jurnal baru
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {showForm && (
        <Modal title="Tambah tahun ajaran" onClose={closeForm} wide>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
          <label className="field span-2">
            <span>Nama</span>
            <input
              name="name"
              value={form.name}
              onChange={updateField}
              placeholder="Contoh: 2026/2027 Ganjil"
              required
            />
          </label>

          <label className="field">
            <span>Tanggal mulai</span>
            <input
              type="date"
              name="startDate"
              value={form.startDate}
              onChange={updateField}
              required
            />
          </label>

          <label className="field">
            <span>Tanggal selesai</span>
            <input
              type="date"
              name="endDate"
              value={form.endDate}
              onChange={updateField}
              required
            />
          </label>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            name="isActive"
            checked={form.isActive}
            onChange={updateField}
          />
          <span>Jadikan tahun ajaran aktif</span>
        </label>

        <div className="form-actions">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan tahun ajaran"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar tahun ajaran</h3>
          <div className="head-badges">
            <span className="badge">{filteredPeriods.length} periode</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Tambah tahun ajaran
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama periode"
            aria-label="Cari tahun ajaran"
          />
        </div>

        {periods.length === 0 ? (
          <p className="muted">Belum ada tahun ajaran.</p>
        ) : filteredPeriods.length === 0 ? (
          <p className="muted">Tidak ada periode yang sesuai pencarian.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Mulai</th>
                  <th>Selesai</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredPeriods.map((period) => (
                  <tr key={period.id}>
                    <td>
                      <strong>{period.name}</strong>
                    </td>
                    <td>{toDateInput(period.startDate)}</td>
                    <td>{toDateInput(period.endDate)}</td>
                    <td>
                      {period.isActive ? (
                        <span className="role-pill student">Aktif</span>
                      ) : (
                        <span className="muted">Nonaktif</span>
                      )}
                    </td>
                    <td className="cell-action">
                      {!period.isActive && (
                        <>
                          <button
                            type="button"
                            className="btn small"
                            onClick={() => activate(period)}
                          >
                            Aktifkan
                          </button>{" "}
                        </>
                      )}
                      <button
                        type="button"
                        className="btn small danger"
                        onClick={() => handleDelete(period)}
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
