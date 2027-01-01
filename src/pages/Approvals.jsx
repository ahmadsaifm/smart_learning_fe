import { useEffect, useState } from "react";
import { api, formatDate, positionLabel } from "../api";
import { useAuth } from "../auth";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

const TYPE_LABELS = {
  teaching_document: "Administrasi pembelajaran",
  procurement: "Pengadaan barang",
  class_activity: "Kegiatan kelas",
  violation_handling: "Penanganan pelanggaran",
  program_report: "Laporan program",
};

const TYPE_OPTIONS = Object.entries(TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const STATUS_LABELS = {
  pending: "Menunggu",
  approved: "Disetujui",
  rejected: "Ditolak",
};

const STATUS_PILL = {
  pending: "teacher",
  approved: "student",
  rejected: "danger",
};

const emptyForm = {
  type: "",
  title: "",
  description: "",
  violationId: "",
};

export default function Approvals() {
  const { user } = useAuth();
  const positions = user.positions || [];
  const isAdmin = user.role === "admin";

  const allowedTypes = [];

  if (isAdmin || positions.includes("wali_kelas")) {
    allowedTypes.push("class_activity");
  }

  if (isAdmin || positions.includes("bp_bk")) {
    allowedTypes.push("violation_handling");
  }

  if (
    isAdmin ||
    ["kurikulum", "kesiswaan", "sarpras", "bp_bk", "kepala_program"].some(
      (position) => positions.includes(position),
    )
  ) {
    allowedTypes.push("program_report");
  }

  const [approvals, setApprovals] = useState([]);
  const [violations, setViolations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [decisionNote, setDecisionNote] = useState("");
  const [deciding, setDeciding] = useState(false);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [list, violationList] = await Promise.all([
        api.approvals(),
        allowedTypes.includes("violation_handling")
          ? api.violations().catch(() => [])
          : Promise.resolve([]),
      ]);

      setApprovals(list);
      setViolations(violationList);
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
      const type = form.type || allowedTypes[0];

      await api.createApproval({
        type,
        title: form.title,
        description: form.description,
        ...(type === "violation_handling" && form.violationId
          ? { violationId: form.violationId }
          : {}),
      });

      setForm(emptyForm);
      setShowForm(false);
      setNotice("Pengajuan approval berhasil dibuat.");
      await load();
      window.dispatchEvent(new Event("smart-school:notifications"));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const selected = approvals.find((item) => item.id === selectedId) || null;
  const pendingSteps = selected
    ? selected.steps?.filter((step) => step.status === "pending") || []
    : [];
  const currentStep = pendingSteps[0] || null;
  const canDecide =
    selected &&
    selected.status === "pending" &&
    currentStep &&
    (isAdmin || positions.includes(currentStep.approverPosition));

  useEffect(() => {
    if (!selected) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") closeDetail();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected]);

  function closeDetail() {
    setSelectedId("");
    setDecisionNote("");
    setError("");
    setNotice("");
  }

  function openCreate() {
    setError("");
    setNotice("");
    setForm(emptyForm);
    setShowForm(true);
  }

  function closeForm() {
    setForm(emptyForm);
    setError("");
    setNotice("");
    setShowForm(false);
  }

  async function handleDecide(decision) {
    if (!selected || !canDecide) return;

    if (decision === "rejected" && !decisionNote.trim()) {
      setError("Catatan penolakan wajib diisi.");
      return;
    }

    setError("");
    setNotice("");
    setDeciding(true);

    try {
      const updated = await api.decideApproval(selected.id, {
        decision,
        note: decisionNote,
      });

      setNotice(
        decision === "rejected"
          ? "Pengajuan ditolak."
          : updated.status === "approved"
            ? "Pengajuan disetujui seluruhnya."
            : "Tahap disetujui; menunggu tahap berikutnya.",
      );
      setDecisionNote("");
      await load();
      window.dispatchEvent(new Event("smart-school:notifications"));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeciding(false);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredApprovals = approvals.filter((request) => {
    if (statusFilter && request.status !== statusFilter) return false;
    if (typeFilter && request.type !== typeFilter) return false;
    if (!query) return true;

    return [
      request.title,
      request.description,
      request.requester?.name,
      TYPE_LABELS[request.type],
      STATUS_LABELS[request.status],
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });
  const totalPages = Math.max(
    1,
    Math.ceil(filteredApprovals.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const visibleApprovals = filteredApprovals.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function stepSummary(request) {
    if (request.status !== "pending") return STATUS_LABELS[request.status];

    const pending = request.steps?.find((step) => step.status === "pending");
    if (!pending) return "-";

    return `Tahap ${pending.order}/${request.steps.length} · ${positionLabel(
      pending.approverPosition,
    )}`;
  }

  const selectedType = form.type || allowedTypes[0] || "";

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Approval Berjenjang</h2>
          <p className="muted">
            Ajukan dan putuskan persetujuan sesuai jabatan; setiap keputusan
            tercatat di audit log dan memicu notifikasi
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {allowedTypes.length > 0 && showForm && (
        <Modal title="Buat pengajuan approval" onClose={closeForm} wide>
          {error && <div className="alert error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
            <label className="field">
              <span>Jenis pengajuan</span>
              <select
                name="type"
                value={selectedType}
                onChange={updateField}
              >
                {allowedTypes.map((type) => (
                  <option key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Judul</span>
              <input
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="Contoh: Studi lapangan kelas XI IPS 1"
                required
              />
            </label>

            <label className="field span-2">
              <span>Deskripsi</span>
              <textarea
                name="description"
                value={form.description}
                onChange={updateField}
                rows={2}
                placeholder="Keterangan singkat pengajuan"
              />
            </label>

            {selectedType === "violation_handling" && (
              <label className="field span-2">
                <span>Pelanggaran terkait (opsional)</span>
                <select
                  name="violationId"
                  value={form.violationId}
                  onChange={updateField}
                >
                  <option value="">Tidak dikaitkan</option>
                  {violations.map((violation) => (
                    <option key={violation.id} value={violation.id}>
                      {violation.student?.user?.name} — {violation.category}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Menyimpan…" : "Ajukan approval"}
            </button>
          </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar pengajuan</h3>
          <div className="head-badges">
            <span className="badge">{filteredApprovals.length} pengajuan</span>
            {allowedTypes.length > 0 && (
              <button
                type="button"
                className="btn small primary"
                onClick={openCreate}
              >
                Buat pengajuan
              </button>
            )}
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul atau pengaju"
            aria-label="Cari pengajuan approval"
          />

          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status approval"
          >
            <option value="">Semua status</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            className="filter-input"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label="Filter jenis approval"
          >
            <option value="">Semua jenis</option>
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {approvals.length === 0 ? (
          <p className="muted">Belum ada pengajuan approval.</p>
        ) : filteredApprovals.length === 0 ? (
          <p className="muted">Tidak ada pengajuan yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Judul</th>
                  <th>Jenis</th>
                  <th>Pengaju</th>
                  <th>Tahap</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleApprovals.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong>{request.title}</strong>
                      {request.description && (
                        <small className="cell-sub">
                          {request.description}
                        </small>
                      )}
                    </td>
                    <td>{TYPE_LABELS[request.type] || request.type}</td>
                    <td>{request.requester?.name}</td>
                    <td>{stepSummary(request)}</td>
                    <td>
                      <span
                        className={`role-pill ${
                          STATUS_PILL[request.status] || "admin"
                        }`}
                      >
                        {STATUS_LABELS[request.status] || request.status}
                      </span>
                    </td>
                    <td className="cell-action">
                      <button
                        type="button"
                        className={
                          selectedId === request.id
                            ? "btn small primary"
                            : "btn small"
                        }
                        onClick={() => {
                          setSelectedId(request.id);
                          setDecisionNote("");
                          setError("");
                          setNotice("");
                        }}
                      >
                        Detail
                      </button>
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
          total={filteredApprovals.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>

      {selected && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetail();
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Detail approval ${selected.title}`}
          >
            <div className="modal-head">
              <div>
                <h3>{selected.title}</h3>
                <p className="muted" style={{ marginTop: 4 }}>
                  {TYPE_LABELS[selected.type]} · diajukan oleh{" "}
                  {selected.requester?.name} · {selected.period?.name || "-"}
                </p>
              </div>

              <div className="modal-head-actions">
                <span
                  className={`role-pill ${
                    STATUS_PILL[selected.status] || "admin"
                  }`}
                >
                  {STATUS_LABELS[selected.status] || selected.status}
                </span>
                <button
                  type="button"
                  className="btn small ghost"
                  onClick={closeDetail}
                >
                  Tutup
                </button>
              </div>
            </div>

            {error && <div className="alert error">{error}</div>}
            {notice && <div className="alert success">{notice}</div>}

            {selected.description && <p>{selected.description}</p>}

            <ol className="approval-steps">
              {selected.steps?.map((step) => {
                const isCurrent = currentStep?.id === step.id;

                return (
                  <li
                    key={step.id}
                    className={`approval-step${isCurrent ? " current" : ""}`}
                  >
                    <div>
                      <strong>
                        {step.order}. {positionLabel(step.approverPosition)}
                      </strong>
                      <small>
                        {step.decidedAt
                          ? `${step.approver?.name || "-"} · ${formatDate(
                              step.decidedAt,
                            )}`
                          : isCurrent
                            ? "Menunggu keputusan"
                            : "Belum dijalankan"}
                      </small>
                      {step.note && <small>Catatan: {step.note}</small>}
                    </div>
                    <span
                      className={`role-pill ${
                        STATUS_PILL[step.status] || "admin"
                      }`}
                    >
                      {STATUS_LABELS[step.status] || step.status}
                    </span>
                  </li>
                );
              })}
            </ol>

            {selected.status === "pending" && currentStep && (
              canDecide ? (
                <div className="approval-note">
                  <label className="field">
                    <span>Catatan (wajib untuk tolak)</span>
                    <textarea
                      rows={2}
                      value={decisionNote}
                      onChange={(event) => setDecisionNote(event.target.value)}
                      placeholder={`Keputusan untuk tahap ${positionLabel(
                        currentStep.approverPosition,
                      )}`}
                    />
                  </label>

                  <div className="form-actions">
                    <button
                      type="button"
                      className="btn primary"
                      disabled={deciding}
                      onClick={() => handleDecide("approved")}
                    >
                      {deciding ? "Memproses…" : "Setujui"}
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      disabled={deciding}
                      onClick={() => handleDecide("rejected")}
                    >
                      Tolak
                    </button>
                  </div>
                </div>
              ) : (
                <p className="muted approval-note">
                  Menunggu keputusan jabatan{" "}
                  {positionLabel(currentStep.approverPosition)}.
                </p>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
