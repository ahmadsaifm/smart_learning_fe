import { NavLink } from "react-router-dom";
import { positionLabel, roleLabel } from "../api";
import { useAuth } from "../auth";
import ThemeToggle from "./ThemeToggle";

const menu = [
  { to: "/", label: "Dashboard", roles: ["admin", "teacher", "student"] },
  { to: "/materials", label: "Materi", roles: ["admin", "teacher", "student"] },
  { to: "/assignments", label: "Tugas", roles: ["admin", "teacher", "student"] },
  { to: "/my-attendance", label: "Kehadiran", roles: ["student"] },
  { to: "/grades", label: "Nilai", roles: ["student"] },
  { to: "/attendance", label: "Absensi", roles: ["admin", "teacher"] },
  { to: "/journal", label: "Jurnal", roles: ["admin", "teacher"] },
  {
    to: "/teaching-documents",
    label: "Administrasi Pembelajaran",
    roles: ["admin", "teacher"],
  },
  {
    to: "/homeroom-attendance",
    label: "Absensi Kelas",
    roles: ["admin", "teacher"],
    positions: ["wali_kelas"],
  },
  { to: "/violations", label: "Pelanggaran", roles: ["admin", "teacher"] },
  {
    to: "/monitoring",
    label: "Monitoring",
    roles: ["admin", "teacher"],
    positions: ["wali_kelas", "bp_bk", "kesiswaan"],
  },
  {
    to: "/monitoring-kbm",
    label: "Monitoring KBM",
    roles: ["admin", "teacher"],
    positions: ["kurikulum"],
  },
  { to: "/reports", label: "Laporan", roles: ["admin", "teacher"] },
  { to: "/supervision", label: "Pengawasan", roles: ["admin", "teacher", "student"] },
  { to: "/teachings", label: "Pengajaran", roles: ["admin"] },
  {
    to: "/schedules",
    label: "Jadwal Pelajaran",
    roles: ["admin", "teacher"],
    positions: ["kurikulum"],
  },
  { to: "/periods", label: "Tahun Ajaran", roles: ["admin"] },
  { to: "/positions", label: "Jabatan", roles: ["admin"] },
  { to: "/master", label: "Kelas & Mapel", roles: ["admin"] },
  { to: "/users", label: "Pengguna", roles: ["admin"] },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  const items = menu.filter((item) => {
    if (!item.roles.includes(user.role)) return false;
    if (user.role === "admin") return true;
    if (!item.positions) return true;

    return item.positions.some((position) =>
      user.positions?.includes(position),
    );
  });

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Lewati ke konten utama
      </a>

      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">SS</span>
          <div>
            <strong>Smart School</strong>
            <small>Administrasi & KBM</small>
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

          <NavLink
            to="/guide"
            className={({ isActive }) =>
              isActive ? "nav-link nav-guide active" : "nav-link nav-guide"
            }
          >
            Panduan Penggunaan
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <span className="role-chip">{roleLabel(user.role)}</span>
          {user.positions?.length > 0 && (
            <p className="sidebar-positions">
              {user.positions.map(positionLabel).join(" · ")}
            </p>
          )}
          <p className="sidebar-email">{user.email}</p>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <h1>{user.name}</h1>

          <div className="topbar-actions">
            <ThemeToggle />

            <button type="button" className="btn ghost" onClick={logout}>
              Keluar
            </button>
          </div>
        </header>

        <main id="main-content" className="content">
          {children}
        </main>
      </div>
    </div>
  );
}
