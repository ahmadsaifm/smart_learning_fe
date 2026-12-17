import { useEffect, useState } from "react";
import { api } from "../api";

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

  useEffect(() => {
    api
      .myAttendance()
      .then(setItems)
      .catch((err) => setError(err.message));
  }, []);

  const counts = items.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Kehadiran Saya</h2>
          <p className="muted">
            Riwayat kehadiran per mata pelajaran.
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <section className="stat-grid">
        {STATUS_ORDER.map((status) => (
          <div className="stat-card" key={status}>
            <span className="stat-label">{STATUS_LABELS[status]}</span>
            <strong>{counts[status] || 0}</strong>
          </div>
        ))}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Riwayat kehadiran</h3>
          <span className="badge">{items.length} catatan</span>
        </div>

        {items.length === 0 ? (
          <p className="muted">Belum ada catatan kehadiran.</p>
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
                {items.map((item) => (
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
  );
}
