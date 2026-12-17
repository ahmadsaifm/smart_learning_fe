import { NavLink } from "react-router-dom";
import { roleLabel } from "../api";
import { useAuth } from "../auth";

const menu = [
  { to: "/", label: "Dashboard", roles: ["admin", "teacher", "student"] },
  { to: "/materials", label: "Materi", roles: ["admin", "teacher", "student"] },
  { to: "/assignments", label: "Tugas", roles: ["admin", "teacher", "student"] },
  { to: "/my-attendance", label: "Kehadiran", roles: ["student"] },
  { to: "/grades", label: "Nilai", roles: ["student"] },
  { to: "/attendance", label: "Absensi", roles: ["admin", "teacher"] },
  { to: "/journal", label: "Jurnal", roles: ["admin", "teacher"] },
  { to: "/supervision", label: "Pengawasan", roles: ["admin", "teacher", "student"] },
  { to: "/teachings", label: "Pengajaran", roles: ["admin"] },
  { to: "/periods", label: "Tahun Ajaran", roles: ["admin"] },
  { to: "/master", label: "Kelas & Mapel", roles: ["admin"] },
  { to: "/users", label: "Pengguna", roles: ["admin"] },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  const items = menu.filter((item) => item.roles.includes(user.role));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">SS</span>
          <div>
            <strong>Smart School</strong>
            <small>Learning Platform</small>
          </div>
        </div>

        <nav>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="role-chip">{roleLabel(user.role)}</span>
          <p className="sidebar-email">{user.email}</p>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <p className="topbar-hello">Selamat datang,</p>
            <h1>{user.name}</h1>
          </div>

          <button type="button" className="btn ghost" onClick={logout}>
            Keluar
          </button>
        </header>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}
