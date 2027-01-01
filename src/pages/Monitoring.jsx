import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { currentMonth } from "../components/Calendar";

export default function Monitoring() {
  const { user } = useAuth();
  const canMonitorStudents =
    user.role === "admin" ||
    user.positions?.some(
      (position) => position === "bp_bk" || position === "kesiswaan",
    );

  const [tab, setTab] = useState("attendance");
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    loadData();
  }, [tab, classId, month]);

  async function loadClasses() {
    try {
      if (user.role === "admin" || canMonitorStudents) {
        const list = await api.classes();
        setClasses(list);
        setClassId((current) => current || list[0]?.id || "");
        return;
      }

      const homeroomClasses = (user.staffAssignments || [])
        .filter(
          (assignment) =>
            assignment.position === "wali_kelas" &&
            assignment.period?.isActive &&
            assignment.class,
        )
        .map((assignment) => assignment.class);

      setClasses(homeroomClasses);

      if (homeroomClasses.length > 0) {
        setClassId(homeroomClasses[0].id);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadData() {
    setError("");
    setData(null);

    if (tab === "attendance" && !classId) return;

    setLoading(true);

    try {
      if (tab === "attendance") {
        setData(await api.monitoringAttendance({ classId, month }));
      } else {
        setData(await api.monitoringStudents({ classId }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredStudents = data
    ? data.students.filter((student) => {
        if (!query) return true;

        return [student.name, student.nisn, student.class?.name]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      })
    : [];

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Monitoring</h2>
          <p className="muted">
            Pantau absensi kelas dan ringkasan siswa
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="tab-bar">
        <button
          type="button"
          className={tab === "attendance" ? "btn small primary" : "btn small"}
          onClick={() => {
            setTab("attendance");
            setData(null);
          }}
        >
          Absensi Kelas
        </button>
        {canMonitorStudents && (
          <button
            type="button"
            className={tab === "students" ? "btn small primary" : "btn small"}
            onClick={() => {
              setTab("students");
              setData(null);
            }}
          >
            Ringkasan Siswa
          </button>
        )}
      </div>

      <section className="panel">
        <div className="form-grid">
          <label className="field">
            <span>Kelas</span>
            <select
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
            >
              {tab === "students" && <option value="">Semua kelas</option>}
              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.id}>
                  {schoolClass.name}
                </option>
              ))}
            </select>
          </label>

          {tab === "attendance" && (
            <label className="field">
              <span>Bulan rekap</span>
              <input
                type="month"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                required
              />
            </label>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>{tab === "attendance" ? "Rekap absensi kelas" : "Ringkasan siswa"}</h3>
          {data && (
            <span className="badge">
              {tab === "attendance"
                ? `${data.classInfo?.name} · ${data.month || month}`
                : `${filteredStudents.length} siswa`}
            </span>
          )}
        </div>

        {tab === "attendance" && (
          <p className="muted" style={{ marginBottom: 10 }}>
            Rekap kehadiran seluruh siswa selama satu bulan penuh ({month}).
          </p>
        )}

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama atau NISN"
            aria-label="Cari siswa"
          />
        </div>

        {loading && <p className="muted">Memuat data…</p>}

        {!loading && tab === "attendance" && !classId && (
          <p className="muted">Pilih kelas terlebih dahulu</p>
        )}

        {!loading && data && tab === "attendance" && (
          data.students.length === 0 ? (
            <p className="muted">Belum ada siswa di kelas ini.</p>
          ) : filteredStudents.length === 0 ? (
            <p className="muted">Tidak ada siswa yang sesuai pencarian.</p>
          ) : (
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
                  {filteredStudents.map((student) => (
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
          )
        )}

        {!loading && data && tab === "students" && (
          data.students.length === 0 ? (
            <p className="muted">Belum ada siswa.</p>
          ) : filteredStudents.length === 0 ? (
            <p className="muted">Tidak ada siswa yang sesuai pencarian.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Siswa</th>
                    <th>Kelas</th>
                    <th>Hadir</th>
                    <th>Alpa</th>
                    <th>Total Absensi</th>
                    <th>Persentase Hadir</th>
                    <th>Pelanggaran</th>
                    <th>Poin</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <strong>{student.name}</strong>
                        <small className="cell-sub">{student.nisn || "-"}</small>
                      </td>
                      <td>{student.class?.name || "-"}</td>
                      <td>{student.present}</td>
                      <td>{student.absent}</td>
                      <td>{student.total}</td>
                      <td>
                        <strong>{student.percentage}%</strong>
                      </td>
                      <td>
                        {student.openViolationCount} terbuka /{" "}
                        {student.violationCount} total
                      </td>
                      <td>{student.violationPoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>
    </div>
  );
}
