import { useEffect, useState } from "react";
import { api, formatDate } from "../api";

export default function MonitoringKbm() {
  const [tab, setTab] = useState("kbm");
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [kbm, setKbm] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    Promise.all([api.classes(), api.subjects()])
      .then(([classList, subjectList]) => {
        setClasses(classList);
        setSubjects(subjectList);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadData();
  }, [tab, classId, subjectId]);

  async function loadData() {
    setError("");
    setLoading(true);

    try {
      const params = {};

      if (classId) params.classId = classId;
      if (subjectId) params.subjectId = subjectId;

      if (tab === "kbm") {
        setKbm(await api.monitoringKbm(params));
      } else {
        setMaterials(await api.monitoringMaterials(params));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const query = search.trim().toLowerCase();
  const teachingRows = kbm
    ? kbm.teachings.filter((row) => {
        if (!query) return true;

        return [row.teacher?.name, row.subject?.name, row.class?.name]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      })
    : [];
  const filteredMaterials = materials.filter((material) => {
    if (!query) return true;

    return [
      material.title,
      material.teaching?.subject?.name,
      material.teaching?.class?.name,
      material.teaching?.teacher?.user?.name,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const summaryCards = kbm
    ? [
        { label: "Pertemuan", value: kbm.summary.meetings },
        { label: "Absensi", value: kbm.summary.attendanceRecords },
        { label: "Jurnal", value: kbm.summary.journals },
        { label: "Dokumen", value: kbm.summary.documents },
        { label: "Materi", value: kbm.summary.materials },
        { label: "Tugas", value: kbm.summary.assignments },
      ]
    : [];

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Monitoring KBM &amp; Materi</h2>
          <p className="muted">
            Pantau kelengkapan administrasi, jurnal, dan materi pembelajaran
            per guru dan kelas
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="tab-bar">
        <button
          type="button"
          className={tab === "kbm" ? "btn small primary" : "btn small"}
          onClick={() => {
            setTab("kbm");
            setSearch("");
          }}
        >
          Ringkasan KBM
        </button>
        <button
          type="button"
          className={tab === "materials" ? "btn small primary" : "btn small"}
          onClick={() => {
            setTab("materials");
            setSearch("");
          }}
        >
          Materi
        </button>
      </div>

      <section className="panel">
        <div className="form-grid">
          <label className="field">
            <span>Kelas</span>
            <select
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
            >
              <option value="">Semua kelas</option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.id}>
                  {schoolClass.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Mata pelajaran</span>
            <select
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
            >
              <option value="">Semua mapel</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {tab === "kbm" ? (
        <>
          {kbm && (
            <section className="stat-grid">
              {summaryCards.map((card) => (
                <div className="stat-card" key={card.label}>
                  <span className="stat-label">{card.label}</span>
                  <strong>{card.value}</strong>
                </div>
              ))}
            </section>
          )}

          <section className="panel">
            <div className="panel-head">
              <h3>Ringkasan KBM per pengajaran</h3>
              <span className="badge">{teachingRows.length} pengajaran</span>
            </div>

            <div className="filter-bar">
              <input
                className="filter-input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari guru, mapel, atau kelas"
                aria-label="Cari pengajaran"
              />
            </div>

            {loading ? (
              <p className="muted">Memuat data…</p>
            ) : !kbm ? null : kbm.teachings.length === 0 ? (
              <p className="muted">Belum ada pengajaran.</p>
            ) : teachingRows.length === 0 ? (
              <p className="muted">
                Tidak ada pengajaran yang sesuai filter.
              </p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Guru</th>
                      <th>Mapel</th>
                      <th>Kelas</th>
                      <th>Pertemuan</th>
                      <th>Absensi</th>
                      <th>Jurnal</th>
                      <th>Dokumen</th>
                      <th>Materi</th>
                      <th>Tugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachingRows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.teacher?.name}</strong>
                        </td>
                        <td>{row.subject?.name}</td>
                        <td>{row.class?.name}</td>
                        <td>{row.meetings}</td>
                        <td>{row.attendanceRecords}</td>
                        <td>{row.journals}</td>
                        <td>{row.documents}</td>
                        <td>{row.materials}</td>
                        <td>{row.assignments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="panel">
          <div className="panel-head">
            <h3>Materi pembelajaran</h3>
            <span className="badge">{filteredMaterials.length} materi</span>
          </div>

          <div className="filter-bar">
            <input
              className="filter-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul materi atau guru"
              aria-label="Cari materi"
            />
          </div>

          {loading ? (
            <p className="muted">Memuat data…</p>
          ) : materials.length === 0 ? (
            <p className="muted">Belum ada materi.</p>
          ) : filteredMaterials.length === 0 ? (
            <p className="muted">Tidak ada materi yang sesuai filter.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Judul</th>
                    <th>Mapel</th>
                    <th>Kelas</th>
                    <th>Guru</th>
                    <th>Dibuat</th>
                    <th>File</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMaterials.map((material) => (
                    <tr key={material.id}>
                      <td>
                        <strong>{material.title}</strong>
                        {material.description && (
                          <small className="cell-sub">
                            {material.description}
                          </small>
                        )}
                      </td>
                      <td>{material.teaching?.subject?.name}</td>
                      <td>{material.teaching?.class?.name}</td>
                      <td>{material.teaching?.teacher?.user?.name}</td>
                      <td>{formatDate(material.createdAt)}</td>
                      <td>
                        {material.fileUrl ? (
                          <a
                            className="link"
                            href={material.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Buka
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
