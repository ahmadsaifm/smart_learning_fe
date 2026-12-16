import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, roleLabel } from "../api";
import { useAuth } from "../auth";

export default function Dashboard() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [assignmentList, userList, classList] = await Promise.all([
          api.assignments(),
          user.role === "admin" ? api.users() : Promise.resolve([]),
          user.role === "admin" ? api.classes() : Promise.resolve([]),
        ]);

        setAssignments(assignmentList);
        setUsers(userList);
        setClasses(classList);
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

  return (
    <div className="stack">
      {error && <div className="alert error">{error}</div>}

      <section className="hero">
        <div>
          <p className="eyebrow">{roleLabel(user.role)}</p>
          <h2>Selamat datang, {user.name}</h2>
          <p className="muted">
            Pantau tugas, pengumpulan, dan data akademik dari satu tempat.
          </p>
        </div>
        <Link className="btn primary" to="/assignments">
          Lihat tugas
        </Link>
      </section>

      <section className="stat-grid">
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
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Deadline terdekat</h3>
          <Link className="link" to="/assignments">
            Semua tugas
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <p className="muted">Belum ada tugas dengan deadline mendatang.</p>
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
                  <span className="deadline">{formatDate(assignment.deadline)}</span>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}
