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

export default function Attendance() {
  const { user } = useAuth();

  const [teachings, setTeachings] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [date, setDate] = useState(todayInput());
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({});
  const [month, setMonth] = useState(currentMonth());
  const [calendarCounts, setCalendarCounts] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadTeachings();
  }, []);

  useEffect(() => {
    if (teachingId) loadAttendance();
  }, [teachingId, date]);

  useEffect(() => {
    if (teachingId) loadMonthAttendance();
  }, [teachingId, month]);

  async function loadMonthAttendance() {
    try {
      const list = await api.attendances(teachingId, undefined, month);
      setCalendarCounts(countAttendanceByDate(list));
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadTeachings() {
    try {
      const list = await api.teachings();

      setTeachings(
        user.role === "teacher"
          ? list.filter((item) => item.teacher?.userId === user.id)
          : list,
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadAttendance() {
    setError("");
    setNotice("");

    const teaching = teachings.find((item) => item.id === teachingId);

    if (!teaching) return;

    try {
      const [studentList, attendanceList] = await Promise.all([
        api.students(teaching.class?.id),
        api.attendances(teachingId, date),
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
      const payload = {
        teachingId,
        date,
        records: students.map((student) => ({
          studentId: student.id,
          status: records[student.id]?.status || "present",
          note: records[student.id]?.note || "",
        })),
      };

      await api.saveAttendances(payload);
      setNotice("Absensi berhasil disimpan.");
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
          <h2>Absensi</h2>
          <p className="muted">
            Isi kehadiran siswa per kelas dan tanggal
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <section className="panel">
        <div className="form-grid">
          <label className="field">
            <span>Pengajaran</span>
            <select
              value={teachingId}
              onChange={(event) => setTeachingId(event.target.value)}
            >
              <option value="">Pilih pengajaran</option>
              {teachings.map((teaching) => (
                <option key={teaching.id} value={teaching.id}>
                  {teaching.subject?.name} · {teaching.class?.name} ·{" "}
                  {teaching.teacher?.user?.name}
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

      {teachingId && (
        <div className="side-layout">
          <CalendarPanel
            className="calendar-side"
            title="Kalender absensi"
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
                          <small className="cell-sub">{student.nisn || "-"}</small>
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
                  {saving ? "Menyimpan…" : "Simpan absensi"}
                </button>
              </div>
            </>
          )}
          </section>
        </div>
      )}
    </div>
  );
}
