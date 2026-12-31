import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import CalendarPanel from "../components/CalendarPanel";
import { currentMonth } from "../components/Calendar";
import {
  ATTENDANCE_LEGEND,
  buildAttendanceMarks,
  countAttendanceByDate,
} from "../components/attendanceMarks";

const STATUS_OPTIONS = [
  { value: "present", label: "Hadir" },
  { value: "late", label: "Terlambat" },
  { value: "excused", label: "Izin" },
  { value: "absent", label: "Alpa" },
];

function todayInput() {
  return new Date().toISOString().slice(0, 10);
}

export default function HomeroomAttendance() {
  const { user } = useAuth();

  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(todayInput());
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({});
  const [month, setMonth] = useState(currentMonth());
  const [calendarCounts, setCalendarCounts] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (classId) loadAttendance();
  }, [classId, date]);

  useEffect(() => {
    if (classId) loadMonthAttendance();
  }, [classId, month]);

  async function loadMonthAttendance() {
    try {
      const list = await api.dailyAttendances(classId, undefined, month);
      setCalendarCounts(countAttendanceByDate(list));
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadClasses() {
    try {
      if (user.role === "admin") {
        const list = await api.classes();
        setClasses(list);
        if (list.length > 0) setClassId(list[0].id);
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

  async function loadAttendance() {
    setError("");
    setNotice("");

    try {
      const [studentList, attendanceList] = await Promise.all([
        api.students(classId),
        api.dailyAttendances(classId, date),
      ]);

      const existing = {};

      for (const item of attendanceList) {
        existing[item.student?.id] = {
          status: item.status,
          note: item.note || "",
        };
      }

      const nextRecords = {};

      for (const student of studentList) {
        nextRecords[student.id] = existing[student.id] || {
          status: "present",
          note: "",
        };
      }

      setStudents(studentList);
      setRecords(nextRecords);
    } catch (err) {
      setError(err.message);
    }
  }

  function updateRecord(event, studentId) {
    const field = event.target.name;
    const value = event.target.value;

    setRecords((prev) => ({
      ...prev,
      [studentId]: {
        status: "present",
        note: "",
        ...prev[studentId],
        [field]: value,
      },
    }));
  }

  async function handleSave() {
    setError("");
    setNotice("");
    setSaving(true);

    try {
      await api.saveDailyAttendances({
        classId,
        date,
        records: students.map((student) => ({
          studentId: student.id,
          status: records[student.id]?.status || "present",
          note: records[student.id]?.note || "",
        })),
      });

      setNotice("Absensi kelas berhasil disimpan.");
      await loadAttendance();
      await loadMonthAttendance();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Absensi Kelas</h2>
          <p className="muted">
            Absensi harian wali kelas, terpisah dari absensi mata pelajaran
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {classes.length === 0 ? (
        <section className="panel">
          <p className="muted">
            Anda belum ditetapkan sebagai wali kelas pada tahun ajaran aktif
          </p>
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="form-grid">
              <label className="field">
                <span>Kelas</span>
                <select
                  value={classId}
                  onChange={(event) => setClassId(event.target.value)}
                >
                  {classes.map((schoolClass) => (
                    <option key={schoolClass.id} value={schoolClass.id}>
                      {schoolClass.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Tanggal</span>
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
            </div>
          </section>

          {classId && (
            <div className="side-layout">
              <CalendarPanel
                className="calendar-side"
                title="Kalender absensi kelas"
                badge={month}
                month={month}
                onMonthChange={setMonth}
                selectedDate={date}
                onSelectDate={setDate}
                marks={buildAttendanceMarks(calendarCounts)}
                legend={ATTENDANCE_LEGEND}
              />

              <section className="panel side-main">
              <div className="panel-head">
                <h3>Daftar siswa</h3>
                <span className="badge">{students.length} siswa</span>
              </div>

              {students.length === 0 ? (
                <p className="muted">Belum ada siswa di kelas ini.</p>
              ) : (
                <>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Siswa</th>
                          <th>Status</th>
                          <th>Catatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student) => (
                          <tr key={student.id}>
                            <td>
                              <strong>{student.user?.name}</strong>
                              <small className="cell-sub">
                                {student.nisn || "-"}
                              </small>
                            </td>
                            <td>
                              <select
                                className="table-select"
                                name="status"
                                value={records[student.id]?.status || "present"}
                                onChange={(event) =>
                                  updateRecord(event, student.id)
                                }
                              >
                                {STATUS_OPTIONS.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <input
                                className="table-input"
                                name="note"
                                value={records[student.id]?.note || ""}
                                onChange={(event) =>
                                  updateRecord(event, student.id)
                                }
                                placeholder="Opsional"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="form-actions">
                    <button
                      type="button"
                      className="btn primary"
                      disabled={saving}
                      onClick={handleSave}
                    >
                      {saving ? "Menyimpan…" : "Simpan absensi kelas"}
                    </button>
                  </div>
                </>
              )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
