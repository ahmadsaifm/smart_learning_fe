import { useEffect, useState } from "react";
import { api, downloadReport, formatDate } from "../api";
import { useAuth } from "../auth";

const TABS = [
  { id: "grades", label: "Rekap Nilai", path: "/reports/grades" },
  { id: "attendance", label: "Rekap Kehadiran", path: "/reports/attendance" },
  { id: "journals", label: "Laporan Jurnal", path: "/reports/journals" },
];

const EMPTY_FILTERS = {
  classId: "",
  subjectId: "",
  teachingId: "",
  periodId: "",
};

export default function Reports() {
  const { user } = useAuth();

  const [tab, setTab] = useState("grades");
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [teachings, setTeachings] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMeta();
  }, []);

  useEffect(() => {
    loadReport();
  }, [tab, filters]);

  async function loadMeta() {
    try {
      const [classList, subjectList, periodList, teachingList] =
        await Promise.all([
          api.classes(),
          api.subjects(),
          api.periods(),
          api.teachings(),
        ]);

      setClasses(classList);
      setSubjects(subjectList);
      setPeriods(periodList);
      setTeachings(
        user.role === "teacher"
          ? teachingList.filter(
              (teaching) => teaching.teacher?.userId === user.id,
            )
          : teachingList,
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadReport() {
    setError("");
    setData(null);

    if (tab !== "journals" && !filters.classId) return;

    setLoading(true);

    try {
      if (tab === "grades") {
        setData(await api.reportsGrades(filters));
      } else if (tab === "attendance") {
        setData(await api.reportsAttendance(filters));
      } else {
        setData(await api.reportsJournals(filters));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function updateFilter(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  async function handleExport(format) {
    setError("");

    try {
      const path = TABS.find((item) => item.id === tab).path;
      await downloadReport(path, filters, format);
    } catch (err) {
      setError(err.message);
    }
  }

  const activeTab = TABS.find((item) => item.id === tab);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Laporan & Rekap</h2>
          <p className="muted">
            Rekap nilai, kehadiran, dan jurnal mengajar siap diekspor
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="tab-bar">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? "btn small primary" : "btn small"}
            onClick={() => {
              setTab(item.id);
              setData(null);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="panel">
        <div className="form-grid report-filters">
          <label className="field">
            <span>Kelas</span>
            <select
              name="classId"
              value={filters.classId}
              onChange={updateFilter}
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
              name="subjectId"
              value={filters.subjectId}
              onChange={updateFilter}
            >
              <option value="">Semua mapel</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Pengajaran</span>
            <select
              name="teachingId"
              value={filters.teachingId}
              onChange={updateFilter}
            >
              <option value="">Semua pengajaran</option>
              {teachings.map((teaching) => (
                <option key={teaching.id} value={teaching.id}>
                  {teaching.subject?.name} · {teaching.class?.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Tahun ajaran</span>
            <select
              name="periodId"
              value={filters.periodId}
              onChange={updateFilter}
            >
              <option value="">Semua periode</option>
              {periods.map((period) => (
                <option key={period.id} value={period.id}>
                  {period.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>{activeTab.label}</h3>
          <div className="head-badges">
            <button
              type="button"
              className="btn small"
              disabled={!data}
              onClick={() => handleExport("csv")}
            >
              Export CSV
            </button>
            <button
              type="button"
              className="btn small"
              disabled={!data}
              onClick={() => handleExport("xlsx")}
            >
              Export XLSX
            </button>
          </div>
        </div>

        {loading && <p className="muted">Memuat laporan…</p>}

        {!loading && tab !== "journals" && !filters.classId && (
          <p className="muted">Pilih kelas terlebih dahulu untuk melihat rekap.</p>
        )}

        {!loading && data && tab === "grades" && (
          <>
            <p className="muted report-caption">
              Kelas {data.classInfo?.name} · {data.assignments.length} tugas
            </p>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Siswa</th>
                    {data.assignments.map((assignment) => (
                      <th key={assignment.id}>
                        {assignment.title}
                        {assignment.subject && (
                          <small className="th-sub">{assignment.subject}</small>
                        )}
                      </th>
                    ))}
                    <th>Rata-rata</th>
                  </tr>
                </thead>
                <tbody>
                  {data.students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <strong>{student.name}</strong>
                        <small className="cell-sub">{student.nisn || "-"}</small>
                      </td>
                      {data.assignments.map((assignment) => {
                        const entry = student.scores[assignment.id];

                        return (
                          <td key={assignment.id}>
                            {!entry?.submitted ? (
                              <span className="muted">Belum</span>
                            ) : entry.score === null ||
                              entry.score === undefined ? (
                              <span className="muted">Belum dinilai</span>
                            ) : (
                              <strong>{entry.score}</strong>
                            )}
                          </td>
                        );
                      })}
                      <td>
                        <strong>
                          {student.average === null ? "-" : student.average}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {!loading && data && tab === "attendance" && (
          <>
            <p className="muted report-caption">
              Kelas {data.classInfo?.name}
            </p>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Siswa</th>
                    <th>Hadir</th>
                    <th>Terlambat</th>
                    <th>Izin</th>
                    <th>Alpa</th>
                    <th>Total</th>
                    <th>Persentase Hadir</th>
                  </tr>
                </thead>
                <tbody>
                  {data.students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <strong>{student.name}</strong>
                        <small className="cell-sub">{student.nisn || "-"}</small>
                      </td>
                      <td>{student.present}</td>
                      <td>{student.late}</td>
                      <td>{student.excused}</td>
                      <td>{student.absent}</td>
                      <td>{student.total}</td>
                      <td>
                        <strong>{student.percentage}%</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {!loading && data && tab === "journals" && (
          <>
            {data.length === 0 ? (
              <p className="muted">Belum ada jurnal untuk filter ini.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Mapel</th>
                      <th>Kelas</th>
                      <th>Guru</th>
                      <th>Topik</th>
                      <th>Kegiatan</th>
                      <th>Catatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((journal) => (
                      <tr key={journal.id}>
                        <td>{formatDate(journal.date)}</td>
                        <td>{journal.teaching?.subject?.name}</td>
                        <td>{journal.teaching?.class?.name}</td>
                        <td>{journal.teaching?.teacher?.user?.name}</td>
                        <td>
                          <strong>{journal.topic}</strong>
                        </td>
                        <td>{journal.activity || "-"}</td>
                        <td>{journal.note || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
