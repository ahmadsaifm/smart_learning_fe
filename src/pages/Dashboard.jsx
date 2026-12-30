import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, roleLabel } from "../api";
import { useAuth } from "../auth";

export default function Dashboard() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [assignmentList, userList, classList, submissionList, attendanceList] =
          await Promise.all([
            api.assignments(),
            user.role === "admin" ? api.users() : Promise.resolve([]),
            user.role === "admin" ? api.classes() : Promise.resolve([]),
            user.role === "student" ? api.mySubmissions() : Promise.resolve([]),
            user.role === "student" ? api.myAttendance() : Promise.resolve([]),
          ]);

        setAssignments(assignmentList);
        setUsers(userList);
        setClasses(classList);
        setSubmissions(submissionList);
        setAttendance(attendanceList);
      } catch (err) {
        setError(err.message);
      }
    }

    load();
  }, [user.role]);

  const now = Date.now();
  const upcoming = assignments.filter(
    (assignment) => new Date(assignment.deadline).getTime() > now,
  );
  const pendingAssignments =
    user.role === "student"
      ? assignments.filter(
          (assignment) =>
            !submissions.some(
              (submission) => submission.assignmentId === assignment.id,
            ),
        )
      : [];

  const scored = submissions.filter(
    (submission) => submission.score !== null && submission.score !== undefined,
  );
  const averageScore =
    scored.length > 0
      ? Math.round(
          scored.reduce((total, item) => total + item.score, 0) / scored.length,
        )
      : null;
  const presentCount = attendance.filter(
    (item) => item.status === "present",
  ).length;

  return (
    <div className="stack">
      {error && <div className="alert error">{error}</div>}

      <section className="page-head">
        <div>
          <h2>
            {user.role === "student"
              ? "Dashboard siswa"
              : user.role === "teacher"
                ? "Dashboard guru"
                : "Dashboard sekolah"}
          </h2>
          <p className="muted">
            {user.role === "student"
              ? user.student?.class?.name
                ? `Tugas, kehadiran, dan nilai kelas ${user.student.class.name}`
                : "Tugas, kehadiran, dan nilai saya"
              : user.role === "teacher"
                ? "Tugas dan deadline pengajaranmu"
                : "Tugas, pengguna, dan kelas sekolah"}
          </p>
        </div>
        <Link className="btn accent" to="/assignments">
          {user.role === "student" ? "Tugas saya" : "Lihat tugas"}
        </Link>
      </section>

      <section className="stat-grid">
        {user.role === "student" ? (
          <>
            <div className="stat-card">
              <span className="stat-label">Tugas kelas</span>
              <strong>{assignments.length}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Belum dikumpulkan</span>
              <strong>{pendingAssignments.length}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Nilai rata-rata</span>
              <strong>{averageScore === null ? "-" : averageScore}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Hadir tercatat</span>
              <strong>
                {presentCount}/{attendance.length}
              </strong>
            </div>
          </>
        ) : (
          <>
            <div className="stat-card">
              <span className="stat-label">Total tugas</span>
              <strong>{assignments.length}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Tugas mendatang</span>
              <strong>{upcoming.length}</strong>
            </div>
            {user.role === "admin" && (
              <>
                <div className="stat-card">
                  <span className="stat-label">Pengguna</span>
                  <strong>{users.length}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Kelas</span>
                  <strong>{classes.length}</strong>
                </div>
              </>
            )}
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Deadline terdekat</h3>
          <Link className="link" to="/assignments">
            Semua tugas
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <p className="muted">Belum ada tugas dengan deadline mendatang</p>
        ) : (
          <ul className="deadline-list">
            {upcoming
              .slice()
              .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
              .slice(0, 5)
              .map((assignment) => (
                <li key={assignment.id}>
                  <div>
                    <Link to={`/assignments/${assignment.id}`}>
                      {assignment.title}
                    </Link>
                    <small>
                      {assignment.teaching?.subject?.name} ·{" "}
                      {assignment.teaching?.class?.name}
                    </small>
                  </div>
                  <span className="deadline">
                    {formatDate(assignment.deadline)}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}
