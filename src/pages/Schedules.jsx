import { useEffect, useState } from "react";
import { api } from "../api";
import Modal from "../components/Modal";

const DAYS = [
  { value: 1, label: "Senin" },
  { value: 2, label: "Selasa" },
  { value: 3, label: "Rabu" },
  { value: 4, label: "Kamis" },
  { value: 5, label: "Jumat" },
  { value: 6, label: "Sabtu" },
  { value: 7, label: "Minggu" },
];

const emptyForm = {
  teachingId: "",
  dayOfWeek: "1",
  startTime: "07:30",
  endTime: "09:00",
  room: "",
};

function dayLabel(value) {
  return DAYS.find((day) => day.value === Number(value))?.label || "-";
}

function teachingLabel(teaching) {
  return `${teaching.subject?.name} · ${teaching.class?.name} · ${teaching.teacher?.user?.name}`;
}

export default function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [teachings, setTeachings] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [dayFilter, setDayFilter] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [scheduleList, teachingList] = await Promise.all([
        api.schedules(),
        api.teachings(),
      ]);

      setSchedules(scheduleList);
      setTeachings(teachingList);
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEdit(schedule) {
    setError("");
    setNotice("");
    setEditingId(schedule.id);
    setForm({
      teachingId: schedule.teachingId,
      dayOfWeek: String(schedule.dayOfWeek),
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      room: schedule.room || "",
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
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
        room: form.room,
      };

      if (editingId) {
        await api.updateSchedule(editingId, payload);
        setNotice("Jadwal berhasil diperbarui.");
      } else {
        await api.createSchedule(payload);
        setNotice("Jadwal berhasil ditambahkan.");
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(schedule) {
    const confirmed = window.confirm(
      `Hapus jadwal ${schedule.teaching?.subject?.name} hari ${dayLabel(schedule.dayOfWeek)}?`,
    );

    if (!confirmed) return;

    try {
      await api.deleteSchedule(schedule.id);
      setNotice("Jadwal dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const classOptions = [
    ...new Set(
      schedules.map((item) => item.teaching?.class?.name).filter(Boolean),
    ),
  ];
  const filteredSchedules = schedules.filter((schedule) => {
    if (classFilter && schedule.teaching?.class?.name !== classFilter) {
      return false;
    }

    if (dayFilter && String(schedule.dayOfWeek) !== dayFilter) return false;
    if (!query) return true;

    return [
      schedule.teaching?.subject?.name,
      schedule.teaching?.class?.name,
      schedule.teaching?.teacher?.user?.name,
      schedule.room,
      dayLabel(schedule.dayOfWeek),
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Jadwal Pelajaran</h2>
          <p className="muted">
            Atur jadwal mingguan per pengajaran; bentrok guru dan kelas dicegah
            otomatis
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {showForm && (
        <Modal
          title={editingId ? "Ubah jadwal" : "Tambah jadwal"}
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
                  {teachingLabel(teaching)}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Hari</span>
            <select
              name="dayOfWeek"
              value={form.dayOfWeek}
              onChange={updateField}
            >
              {DAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Ruang (opsional)</span>
            <input
              name="room"
              value={form.room}
              onChange={updateField}
              placeholder="Contoh: Ruang X IPA 1"
            />
          </label>

          <label className="field">
            <span>Jam mulai</span>
            <input
              type="time"
              name="startTime"
              value={form.startTime}
              onChange={updateField}
              required
            />
          </label>

          <label className="field">
            <span>Jam selesai</span>
            <input
              type="time"
              name="endTime"
              value={form.endTime}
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
                : "Simpan jadwal"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Jadwal mingguan</h3>
          <div className="head-badges">
            <span className="badge">{filteredSchedules.length} jadwal</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Tambah jadwal
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari mapel, guru, kelas, atau ruang"
            aria-label="Cari jadwal"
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
            value={dayFilter}
            onChange={(event) => setDayFilter(event.target.value)}
            aria-label="Filter hari"
          >
            <option value="">Semua hari</option>
            {DAYS.map((day) => (
              <option key={day.value} value={day.value}>
                {day.label}
              </option>
            ))}
          </select>
        </div>

        {schedules.length === 0 ? (
          <p className="muted">Belum ada jadwal pelajaran.</p>
        ) : filteredSchedules.length === 0 ? (
          <p className="muted">Tidak ada jadwal yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hari</th>
                  <th>Jam</th>
                  <th>Mata pelajaran</th>
                  <th>Kelas</th>
                  <th>Guru</th>
                  <th>Ruang</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredSchedules.map((schedule) => (
                  <tr key={schedule.id}>
                    <td>
                      <strong>{dayLabel(schedule.dayOfWeek)}</strong>
                    </td>
                    <td>
                      {schedule.startTime}–{schedule.endTime}
                    </td>
                    <td>{schedule.teaching?.subject?.name}</td>
                    <td>{schedule.teaching?.class?.name}</td>
                    <td>{schedule.teaching?.teacher?.user?.name}</td>
                    <td>{schedule.room || "-"}</td>
                    <td className="cell-action">
                      <button
                        type="button"
                        className="btn small"
                        onClick={() => startEdit(schedule)}
                      >
                        Ubah
                      </button>{" "}
                      <button
                        type="button"
                        className="btn small danger"
                        onClick={() => handleDelete(schedule)}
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
