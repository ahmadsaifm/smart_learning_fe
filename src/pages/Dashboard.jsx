import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api, formatDate } from "../api";
import { useAuth } from "../auth";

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

export default function Dashboard() {
  const { user } = useAuth();

  if (user.role === "kepala_sekolah") {
    return <Navigate to="/overview" replace />;
  }

  return <DashboardBody />;
}

function DashboardBody() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [overview, setOverview] = useState(null);
  const [errors, setErrors] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      if (user.role === "admin") {
        const results = await Promise.allSettled([
          api.assignments(),
          api.users(),
          api.classes(),
          api.monitoringOverview(),
        ]);
        const collected = [];
        const take = (index, label) => {
          const result = results[index];

          if (result.status === "fulfilled") return result.value;

          collected.push({
            label,
            message:
              result.reason?.message || "Gagal memuat data dari server",
          });
          return null;
        };

        const assignmentList = take(0, "Tugas") || [];
        const userList = take(1, "Pengguna") || [];
        const classList = take(2, "Kelas") || [];
        const overviewData = take(3, "Ringkasan sekolah");

        setAssignments(assignmentList);
        setUsers(userList);
        setClasses(classList);
        setOverview(overviewData);
        setErrors(collected);
        return;
      }

      try {
        const [assignmentList, submissionList, attendanceList] =
          await Promise.all([
            api.assignments(),
            user.role === "student" ? api.mySubmissions() : Promise.resolve([]),
            user.role === "student" ? api.myAttendance() : Promise.resolve([]),
          ]);

        setAssignments(assignmentList);
        setSubmissions(submissionList);
        setAttendance(attendanceList);
      } catch (err) {
        setError(err.message);
      }
    }

    load();
  }, [user.role]);

  const isAdmin = user.role === "admin";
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

  const studentCount =
    users.length > 0
      ? users.filter((item) => item.role === "student").length
      : (overview?.counts?.students ?? 0);
  const teacherCount =
    users.length > 0
      ? users.filter((item) => item.role === "teacher").length
      : (overview?.counts?.teachers ?? 0);

  const runningActivities = overview
    ? [
        {
          label: "Approval menunggu persetujuan",
          value: overview.approvals.pending,
          to: "/approvals",
        },
        {
          label: "Pengajuan pengadaan diajukan",
          value: overview.procurement.submitted,
          to: "/procurements",
        },
        {
          label: "Pelanggaran terbuka",
          value: overview.violations.reported + overview.violations.in_progress,
          to: "/violations",
        },
        {
          label: "Tugas dengan deadline mendatang",
          value: upcoming.length,
          to: "/assignments",
        },
      ]
    : [];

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
                : "Rangkuman siswa, guru, kelas, dan aktivitas yang berjalan"}
          </p>
        </div>
        <Link
          className="btn accent"
          to={isAdmin ? "/overview" : "/assignments"}
        >
          {user.role === "student"
            ? "Tugas saya"
            : isAdmin
              ? "Ringkasan Sekolah"
              : "Lihat tugas"}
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
        ) : isAdmin ? (
          <>
            <div className="stat-card">
              <span className="stat-label">Jumlah siswa</span>
              <strong>{studentCount}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Jumlah guru</span>
              <strong>{teacherCount}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Kelas</span>
              <strong>
                {classes.length > 0
                  ? classes.length
                  : (overview?.counts?.classes ?? 0)}
              </strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Pengguna</span>
              <strong>
                {users.length > 0
                  ? users.length
                  : (overview?.counts?.users ?? 0)}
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
          </>
        )}
      </section>

      {isAdmin && (
        <>
          <section className="panel">
            <div className="panel-head">
              <h3>Aktivitas yang berjalan</h3>
              <span className="badge">
                {runningActivities.reduce(
                  (total, item) => total + item.value,
                  0,
                )}{" "}
                aktivitas
              </span>
            </div>

            {!overview ? (
              <p className="muted">
                Data aktivitas yang berjalan tidak tersedia. Lihat panel Pesan
                error di bawah.
              </p>
            ) : runningActivities.every((item) => item.value === 0) ? (
              <p className="muted">
                Tidak ada aktivitas berjalan saat ini.
              </p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Aktivitas</th>
                      <th>Jumlah</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {runningActivities.map((item) => (
                      <tr key={item.label}>
                        <td>
                          <strong>{item.label}</strong>
                        </td>
                        <td>{item.value}</td>
                        <td className="cell-action">
                          <Link className="link" to={item.to}>
                            Buka
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h3>Aktivitas terbaru</h3>
              <span className="badge">
                {overview?.recentAudit?.length || 0} log
              </span>
            </div>

            {!overview ? (
              <p className="muted">Data aktivitas terbaru tidak tersedia.</p>
            ) : overview.recentAudit.length === 0 ? (
              <p className="muted">Belum ada aktivitas tercatat.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Waktu</th>
                      <th>Pengguna</th>
                      <th>Aksi</th>
                      <th>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.recentAudit.slice(0, 8).map((row) => (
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
                          {row.meta?.title ||
                            row.meta?.path ||
                            `${row.entity}${
                              row.entityId ? ` #${row.entityId}` : ""
                            }`}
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

      {isAdmin && (
        <section className="panel">
          <div className="panel-head">
            <h3>Pesan error</h3>
            <span className="badge">{errors.length} error</span>
          </div>

          {errors.length === 0 ? (
            <p className="muted">
              Tidak ada pesan error. Semua data dashboard berhasil dimuat.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Sumber</th>
                    <th>Pesan error</th>
                  </tr>
                </thead>
                <tbody>
                  {errors.map((item) => (
                    <tr key={item.label}>
                      <td>
                        <span className="role-pill danger">
                          {item.label}
                        </span>
                      </td>
                      <td>{item.message}</td>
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
