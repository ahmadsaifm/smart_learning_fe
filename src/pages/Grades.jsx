import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate } from "../api";

export default function Grades() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    api
      .mySubmissions()
      .then(setItems)
      .catch((err) => setError(err.message));
  }, []);

  const scored = items.filter(
    (item) => item.score !== null && item.score !== undefined,
  );

  const average =
    scored.length > 0
      ? Math.round(
          scored.reduce((total, item) => total + item.score, 0) /
            scored.length,
        )
      : null;

  const query = search.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    const isScored =
      item.score !== null && item.score !== undefined;

    if (statusFilter === "scored" && !isScored) return false;
    if (statusFilter === "unscored" && isScored) return false;
    if (!query) return true;

    return [
      item.assignment?.title,
      item.assignment?.teaching?.subject?.name,
      item.assignment?.teaching?.class?.name,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Nilai Saya</h2>
          <p className="muted">
            Daftar tugas yang sudah dikumpulkan beserta nilainya
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <section className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Nilai rata-rata</span>
          <strong>{average === null ? "-" : average}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Sudah dinilai</span>
          <strong>
            {scored.length}/{items.length}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Belum dinilai</span>
          <strong>{items.length - scored.length}</strong>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar nilai</h3>
          <span className="badge">{filteredItems.length} pengumpulan</span>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari tugas atau mapel"
            aria-label="Cari nilai"
          />

          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status penilaian"
          >
            <option value="">Semua status</option>
            <option value="scored">Sudah dinilai</option>
            <option value="unscored">Belum dinilai</option>
          </select>
        </div>

        {items.length === 0 ? (
          <p className="muted">Belum ada tugas yang dikumpulkan.</p>
        ) : filteredItems.length === 0 ? (
          <p className="muted">Tidak ada data yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tugas</th>
                  <th>Mata pelajaran</th>
                  <th>Kelas</th>
                  <th>Dikumpulkan</th>
                  <th>Nilai</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.assignment?.title}</strong>
                    </td>
                    <td>{item.assignment?.teaching?.subject?.name}</td>
                    <td>{item.assignment?.teaching?.class?.name}</td>
                    <td>{formatDate(item.submittedAt)}</td>
                    <td>
                      {item.score === null || item.score === undefined ? (
                        <span className="role-pill teacher">Belum dinilai</span>
                      ) : (
                        <strong>{item.score}</strong>
                      )}
                    </td>
                    <td className="cell-action">
                      <Link
                        className="btn small"
                        to={`/assignments/${item.assignment?.id}`}
                      >
                        Detail
                      </Link>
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
