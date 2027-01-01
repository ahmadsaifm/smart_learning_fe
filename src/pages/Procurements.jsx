import { useEffect, useState } from "react";
import { api, formatDate } from "../api";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Diajukan" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

const STATUS_LABELS = Object.fromEntries(
  STATUSES.map((item) => [item.value, item.label]),
);

const STATUS_PILL = {
  draft: "admin",
  submitted: "teacher",
  approved: "student",
  rejected: "danger",
};

const emptyForm = {
  title: "",
  description: "",
  estimatedCost: "0",
  status: "draft",
};

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function Procurements() {
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setRequests(await api.procurementRequests());
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEdit(request) {
    setError("");
    setNotice("");
    setEditingId(request.id);
    setForm({
      title: request.title || "",
      description: request.description || "",
      estimatedCost: String(request.estimatedCost ?? 0),
      status: request.status || "draft",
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
        title: form.title,
        description: form.description,
        estimatedCost: Number(form.estimatedCost),
        status: form.status,
      };

      if (editingId) {
        await api.updateProcurement(editingId, payload);
        setNotice("Pengajuan pengadaan diperbarui.");
      } else {
        await api.createProcurement(payload);
        setNotice("Pengajuan pengadaan dibuat.");
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitRequest(request) {
    setError("");
    setNotice("");

    try {
      await api.updateProcurement(request.id, { status: "submitted" });
      setNotice("Pengajuan diajukan dan siap di-approve kepala sekolah.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredRequests = requests.filter((request) => {
    if (statusFilter && request.status !== statusFilter) return false;
    if (!query) return true;

    return [
      request.title,
      request.description,
      request.requestedBy?.name,
      STATUS_LABELS[request.status],
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const statusCounts = requests.reduce((accumulator, request) => {
    accumulator[request.status] = (accumulator[request.status] || 0) + 1;
    return accumulator;
  }, {});

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const visibleRequests = filteredRequests.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Pengadaan &amp; Pengajuan</h2>
          <p className="muted">
            Buat pengajuan pengadaan barang; pengajuan berstatus Diajukan siap
            diproses kepala sekolah
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <section className="stat-grid">
        {STATUSES.map((status) => (
          <div className="stat-card" key={status.value}>
            <span className="stat-label">{status.label}</span>
            <strong>{statusCounts[status.value] || 0}</strong>
          </div>
        ))}
      </section>

      {showForm && (
        <Modal
          title={editingId ? "Ubah pengajuan" : "Buat pengajuan"}
          onClose={cancelEdit}
          wide
        >
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
          <label className="field span-2">
            <span>Judul pengajuan</span>
            <input
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="Contoh: Pengadaan 10 Laptop Praktik"
              required
            />
          </label>

          <label className="field span-2">
            <span>Deskripsi</span>
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              rows={3}
              placeholder="Kebutuhan dan alasan pengadaan"
            />
          </label>

          <label className="field">
            <span>Estimasi biaya (Rp)</span>
            <input
              type="number"
              name="estimatedCost"
              min="0"
              step="1"
              value={form.estimatedCost}
              onChange={updateField}
            />
          </label>

          <label className="field">
            <span>Status</span>
            <select
              name="status"
              value={form.status}
              onChange={updateField}
            >
              <option value="draft">Draft</option>
              <option value="submitted">Diajukan</option>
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
          <button type="submit" className="btn primary" disabled={saving}>
            {saving
              ? "Menyimpan…"
              : editingId
                ? "Simpan perubahan"
                : "Simpan pengajuan"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar pengajuan</h3>
          <div className="head-badges">
            <span className="badge">{filteredRequests.length} pengajuan</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Buat pengajuan
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul atau pengaju"
            aria-label="Cari pengajuan"
          />

          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status pengajuan"
          >
            <option value="">Semua status</option>
            {STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        {requests.length === 0 ? (
          <p className="muted">Belum ada pengajuan pengadaan.</p>
        ) : filteredRequests.length === 0 ? (
          <p className="muted">Tidak ada pengajuan yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Judul</th>
                  <th>Estimasi biaya</th>
                  <th>Status</th>
                  <th>Periode</th>
                  <th>Pengaju</th>
                  <th>Dibuat</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleRequests.map((request) => {
                  const editable = ["draft", "submitted"].includes(
                    request.status,
                  );

                  return (
                    <tr key={request.id}>
                      <td>
                        <strong>{request.title}</strong>
                        {request.description && (
                          <small className="cell-sub">
                            {request.description}
                          </small>
                        )}
                      </td>
                      <td>{formatRupiah(request.estimatedCost)}</td>
                      <td>
                        <span
                          className={`role-pill ${
                            STATUS_PILL[request.status] || "admin"
                          }`}
                        >
                          {STATUS_LABELS[request.status] || request.status}
                        </span>
                      </td>
                      <td>{request.period?.name || "-"}</td>
                      <td>{request.requestedBy?.name}</td>
                      <td>{formatDate(request.createdAt)}</td>
                      <td className="cell-action">
                        {editable && (
                          <button
                            type="button"
                            className="btn small"
                            onClick={() => startEdit(request)}
                          >
                            Ubah
                          </button>
                        )}
                        {editable && request.status === "draft" && (
                          <>
                            {" "}
                            <button
                              type="button"
                              className="btn small primary"
                              onClick={() => submitRequest(request)}
                            >
                              Ajukan
                            </button>
                          </>
                        )}
                        {!editable && <span className="muted">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={safePage}
          pageCount={totalPages}
          total={filteredRequests.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>
    </div>
  );
}
