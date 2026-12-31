import { useEffect, useState } from "react";
import { api, formatDate } from "../api";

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

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .monitoringOverview()
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  const cardsKbm = data
    ? [
        { label: "Guru", value: data.counts.teachers },
        { label: "Siswa", value: data.counts.students },
        { label: "Pengajaran", value: data.counts.teachings },
        { label: "Materi", value: data.counts.materials },
        { label: "Tugas", value: data.counts.assignments },
        { label: "Pengumpulan", value: data.counts.submissions },
        { label: "Absensi KBM", value: data.counts.attendances },
        { label: "Jurnal", value: data.counts.journals },
      ]
    : [];

  const cardsOps = data
    ? [
        { label: "Dokumen pembelajaran", value: data.counts.documents },
        { label: "Jadwal pelajaran", value: data.counts.schedules },
        {
          label: "Pelanggaran terbuka",
          value: data.violations.reported + data.violations.in_progress,
        },
        { label: "Pelanggaran selesai", value: data.violations.resolved },
        { label: "Total barang", value: data.inventory.totalQuantity },
        {
          label: "Barang rusak berat",
          value: data.inventory.broken,
        },
        { label: "Approval menunggu", value: data.approvals.pending },
        { label: "Pengajuan diajukan", value: data.procurement.submitted },
      ]
    : [];

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Ringkasan Sekolah</h2>
          <p className="muted">
            Pantau seluruh kegiatan sekolah: KBM, kesiswaan, sarpras, dan
            approval
          </p>
        </div>
        {data?.period && <span className="badge">{data.period.name}</span>}
      </div>

      {error && <div className="alert error">{error}</div>}

      {!data && !error && <p className="muted">Memuat data…</p>}

      {data && (
        <>
          <section className="panel">
            <h3 className="panel-title">KBM &amp; administrasi</h3>
            <div className="stat-grid">
              {cardsKbm.map((card) => (
                <div className="stat-card" key={card.label}>
                  <span className="stat-label">{card.label}</span>
                  <strong>{card.value}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <h3 className="panel-title">Kesiswaan, sarpras &amp; approval</h3>
            <div className="stat-grid">
              {cardsOps.map((card) => (
                <div className="stat-card" key={card.label}>
                  <span className="stat-label">{card.label}</span>
                  <strong>{card.value}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h3>Status approval &amp; pengadaan</h3>
              <span className="badge">
                {data.approvals.pending +
                  data.approvals.approved +
                  data.approvals.rejected}{" "}
                approval
              </span>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Kategori</th>
                    <th>Menunggu / Draft</th>
                    <th>Disetujui / Diajukan</th>
                    <th>Ditolak / Disetujui</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>Approval berjenjang</strong>
                    </td>
                    <td>{data.approvals.pending}</td>
                    <td>{data.approvals.approved}</td>
                    <td>{data.approvals.rejected}</td>
                    <td>
                      {data.approvals.pending +
                        data.approvals.approved +
                        data.approvals.rejected}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Pengadaan barang</strong>
                    </td>
                    <td>{data.procurement.draft}</td>
                    <td>{data.procurement.submitted}</td>
                    <td>{data.procurement.approved}</td>
                    <td>
                      {data.procurement.draft +
                        data.procurement.submitted +
                        data.procurement.approved +
                        data.procurement.rejected}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Inventaris</strong>
                    </td>
                    <td>Baik: {data.inventory.good}</td>
                    <td>Rusak ringan: {data.inventory.minor_damage}</td>
                    <td>Rusak berat: {data.inventory.broken}</td>
                    <td>{data.inventory.totalQuantity}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="muted" style={{ marginTop: 10 }}>
              Estimasi biaya pengadaan: draft{" "}
              {formatRupiah(data.procurement.estimatedCost.draft)} · diajukan{" "}
              {formatRupiah(data.procurement.estimatedCost.submitted)} ·
              disetujui{" "}
              {formatRupiah(data.procurement.estimatedCost.approved)} · ditolak{" "}
              {formatRupiah(data.procurement.estimatedCost.rejected)}
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h3>Aktivitas terbaru</h3>
              <span className="badge">{data.recentAudit.length} log</span>
            </div>

            {data.recentAudit.length === 0 ? (
              <p className="muted">Belum ada aktivitas tercatat.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Waktu</th>
                      <th>Pengguna</th>
                      <th>Aksi</th>
                      <th>Entitas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentAudit.map((row) => (
                      <tr key={row.id}>
                        <td>{formatDate(row.createdAt)}</td>
                        <td>{row.user?.name}</td>
                        <td>
                          <span
                            className={`role-pill ${
                              ACTION_PILL[row.action] || "admin"
                            }`}
                          >
                            {ACTION_LABELS[row.action] || row.action}
                          </span>
                        </td>
                        <td>
                          {row.entity}
                          {row.meta?.title ? ` · ${row.meta.title}` : ""}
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
