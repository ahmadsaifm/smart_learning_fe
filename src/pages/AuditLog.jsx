import { useEffect, useState } from "react";
import { api, formatDate } from "../api";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 15;

const ACTION_LABELS = {
  create: "Buat",
  update: "Ubah",
  delete: "Hapus",
  approve: "Setujui",
  reject: "Tolak",
};

const ACTION_PILL = {
  create: "student",
  update: "teacher",
  delete: "danger",
  approve: "student",
  reject: "danger",
};

export default function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .auditLogs({ limit: 300 })
      .then(setLogs)
      .catch((err) => setError(err.message));
  }, []);

  const query = search.trim().toLowerCase();
  const actions = [...new Set(logs.map((log) => log.action))];
  const filteredLogs = logs.filter((log) => {
    if (actionFilter && log.action !== actionFilter) return false;
    if (!query) return true;

    return [
      log.user?.name,
      log.user?.email,
      log.action,
      ACTION_LABELS[log.action],
      log.entity,
      log.entityId,
      log.meta?.title,
      log.meta?.path,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });
  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleLogs = filteredLogs.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Audit Log</h2>
          <p className="muted">
            Jejak aksi penting: buat, ubah, hapus, setujui, dan tolak
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <section className="panel">
        <div className="panel-head">
          <h3>Riwayat aktivitas</h3>
          <span className="badge">{filteredLogs.length} log</span>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari pengguna, entitas, atau judul"
            aria-label="Cari audit log"
          />

          <select
            className="filter-input"
            value={actionFilter}
            onChange={(event) => setActionFilter(event.target.value)}
            aria-label="Filter aksi"
          >
            <option value="">Semua aksi</option>
            {actions.map((action) => (
              <option key={action} value={action}>
                {ACTION_LABELS[action] || action}
              </option>
            ))}
          </select>
        </div>

        {logs.length === 0 ? (
          <p className="muted">Belum ada log aktivitas.</p>
        ) : filteredLogs.length === 0 ? (
          <p className="muted">Tidak ada log yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Pengguna</th>
                  <th>Aksi</th>
                  <th>Entitas</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {visibleLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{formatDate(log.createdAt)}</td>
                    <td>
                      <strong>{log.user?.name}</strong>
                      <small className="cell-sub">{log.user?.email}</small>
                    </td>
                    <td>
                      <span
                        className={`role-pill ${
                          ACTION_PILL[log.action] || "admin"
                        }`}
                      >
                        {ACTION_LABELS[log.action] || log.action}
                      </span>
                    </td>
                    <td>
                      <strong>{log.entity}</strong>
                      {log.entityId && (
                        <small className="cell-sub">{log.entityId}</small>
                      )}
                    </td>
                    <td>
                      {log.meta?.title ||
                        log.meta?.path ||
                        (log.meta
                          ? JSON.stringify(log.meta)
                          : "-")}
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
          total={filteredLogs.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>
    </div>
  );
}
