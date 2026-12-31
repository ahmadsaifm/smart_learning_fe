import { useEffect, useState } from "react";
import { api } from "../api";
import CalendarPanel from "../components/CalendarPanel";
import { currentMonth } from "../components/Calendar";
import {
  ATTENDANCE_LEGEND,
  buildAttendanceMarks,
  countAttendanceByDate,
} from "../components/attendanceMarks";

const STATUS_LABELS = {
  present: "Hadir",
  late: "Terlambat",
  excused: "Izin",
  absent: "Alpa",
};

const STATUS_CLASS = {
  present: "student",
  late: "teacher",
  excused: "admin",
  absent: "danger",
};

const STATUS_ORDER = ["present", "late", "excused", "absent"];

function dateOnly(value) {
  return new Date(value).toLocaleDateString("id-ID", {
    dateStyle: "medium",
  });
}

export default function MyAttendance() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [selectedDate, setSelectedDate] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    api
      .myAttendance()
      .then(setItems)
      .catch((err) => setError(err.message));
  }, []);

  const marks = buildAttendanceMarks(countAttendanceByDate(items));
  const summary = items.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});

  const query = search.trim().toLowerCase();

  const filtered = items.filter((item) => {
    const dateKey = String(item.date || "").slice(0, 10);

    if (selectedDate && dateKey !== selectedDate) return false;
    if (statusFilter && item.status !== statusFilter) return false;
    if (!query) return true;

    return [
      item.teaching?.subject?.name,
      item.teaching?.class?.name,
      item.note,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Kehadiran Saya</h2>
          <p className="muted">
            Kalender dan riwayat kehadiran per mata pelajaran
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="side-layout">
        <CalendarPanel
          className="calendar-side"
          title="Kalender kehadiran"
          action={
            selectedDate ? (
              <button
                type="button"
                className="btn small"
                onClick={() => setSelectedDate("")}
              >
                Semua tanggal
              </button>
            ) : null
          }
          month={month}
          onMonthChange={setMonth}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          marks={marks}
          legend={ATTENDANCE_LEGEND}
        />

        <div className="stack side-main">
          <section className="stat-grid">
            {STATUS_ORDER.map((status) => (
              <div className="stat-card" key={status}>
                <span className="stat-label">{STATUS_LABELS[status]}</span>
                <strong>{summary[status] || 0}</strong>
              </div>
            ))}
          </section>

          <section className="panel">
        <div className="panel-head">
          <h3>Riwayat kehadiran</h3>
          <span className="badge">{filtered.length} catatan</span>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari mapel atau catatan"
            aria-label="Cari mata pelajaran atau catatan"
          />

          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status kehadiran"
          >
            <option value="">Semua status</option>
            {STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="muted">Tidak ada catatan kehadiran untuk filter ini.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Mata pelajaran</th>
                  <th>Kelas</th>
                  <th>Status</th>
                  <th>Catatan</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>{dateOnly(item.date)}</td>
                    <td>
                      <strong>{item.teaching?.subject?.name}</strong>
                    </td>
                    <td>{item.teaching?.class?.name}</td>
                    <td>
                      <span
                        className={`role-pill ${STATUS_CLASS[item.status]}`}
                      >
                        {STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td>{item.note || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
          </section>
        </div>
      </div>
    </div>
  );
}
