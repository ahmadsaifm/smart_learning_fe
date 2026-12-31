import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { positionLabel, roleLabel } from "../api";
import { useAuth } from "../auth";
import NotificationBell from "./NotificationBell";
import ThemeToggle from "./ThemeToggle";

const GROUPS = [
  { id: "pembelajaran", label: "Pembelajaran" },
  { id: "kelas", label: "Kelas & Kesiswaan" },
  { id: "kurikulum", label: "Kurikulum" },
  { id: "kepsek", label: "Kepala Sekolah" },
  { id: "sarpras", label: "Sarpras" },
  { id: "laporan", label: "Laporan & Pembinaan" },
  { id: "administrasi", label: "Administrasi Sistem" },
];

const menu = [
  { to: "/", label: "Dashboard", roles: ["admin", "teacher", "student"] },
  {
    to: "/materials",
    label: "Materi",
    roles: ["admin", "teacher", "student"],
    group: "pembelajaran",
  },
  {
    to: "/assignments",
    label: "Tugas",
    roles: ["admin", "teacher", "student"],
    group: "pembelajaran",
  },
  {
    to: "/my-attendance",
    label: "Kehadiran",
    roles: ["student"],
    group: "pembelajaran",
  },
  {
    to: "/grades",
    label: "Nilai",
    roles: ["student"],
    group: "pembelajaran",
  },
  {
    to: "/attendance",
    label: "Absensi",
    roles: ["admin", "teacher"],
    group: "pembelajaran",
  },
  {
    to: "/journal",
    label: "Jurnal",
    roles: ["admin", "teacher"],
    group: "pembelajaran",
  },
  {
    to: "/teaching-documents",
    label: "Administrasi Pembelajaran",
    roles: ["admin", "teacher"],
    group: "pembelajaran",
  },
  {
    to: "/homeroom-attendance",
    label: "Absensi Kelas",
    roles: ["admin", "teacher"],
    positions: ["wali_kelas"],
    group: "kelas",
  },
  {
    to: "/violations",
    label: "Pelanggaran",
    roles: ["admin", "teacher"],
    group: "kelas",
  },
  {
    to: "/monitoring",
    label: "Monitoring",
    roles: ["admin", "teacher"],
    positions: ["wali_kelas", "bp_bk", "kesiswaan"],
    group: "kelas",
  },
  {
    to: "/schedules",
    label: "Jadwal Pelajaran",
    roles: ["admin", "teacher"],
    positions: ["kurikulum"],
    group: "kurikulum",
  },
  {
    to: "/monitoring-kbm",
    label: "Monitoring KBM",
    roles: ["admin", "teacher"],
    positions: ["kurikulum"],
    group: "kurikulum",
  },
  {
    to: "/overview",
    label: "Ringkasan Sekolah",
    roles: ["admin", "teacher"],
    positions: ["kepala_sekolah"],
    group: "kepsek",
  },
  {
    to: "/approvals",
    label: "Approval",
    roles: ["admin", "teacher"],
    positions: [
      "wali_kelas",
      "bp_bk",
      "kesiswaan",
      "kurikulum",
      "sarpras",
      "kepala_sekolah",
    ],
    group: "kepsek",
  },
  {
    to: "/inventory",
    label: "Inventaris",
    roles: ["admin", "teacher"],
    positions: ["sarpras"],
    group: "sarpras",
  },
  {
    to: "/procurements",
    label: "Pengadaan & Pengajuan",
    roles: ["admin", "teacher"],
    positions: ["sarpras"],
    group: "sarpras",
  },
  {
    to: "/reports",
    label: "Laporan",
    roles: ["admin", "teacher"],
    group: "laporan",
  },
  {
    to: "/supervision",
    label: "Pengawasan",
    roles: ["admin", "teacher", "student"],
    group: "laporan",
  },
  {
    to: "/teachings",
    label: "Pengajaran",
    roles: ["admin"],
    group: "administrasi",
  },
  {
    to: "/periods",
    label: "Tahun Ajaran",
    roles: ["admin"],
    group: "administrasi",
  },
  {
    to: "/positions",
    label: "Jabatan",
    roles: ["admin"],
    group: "administrasi",
  },
  {
    to: "/master",
    label: "Kelas & Mapel",
    roles: ["admin"],
    group: "administrasi",
  },
  {
    to: "/users",
    label: "Pengguna",
    roles: ["admin"],
    group: "administrasi",
  },
  {
    to: "/audit-log",
    label: "Audit Log",
    roles: ["admin"],
    group: "administrasi",
  },
];

function NavGroup({ group, items, pathname }) {
  const containsActive = items.some(
    (item) =>
      pathname === item.to ||
      (item.to !== "/" && pathname.startsWith(`${item.to}/`)),
  );
  const [open, setOpen] = useState(containsActive);

  useEffect(() => {
    if (containsActive) setOpen(true);
  }, [containsActive]);

  return (
    <div className="nav-group">
      <button
        type="button"
        className={`nav-group-toggle${containsActive ? " has-active" : ""}`}
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
      >
        <span>{group.label}</span>
        <span
          className={`nav-group-chevron${open ? " open" : ""}`}
          aria-hidden="true"
        >
          ›
        </span>
      </button>

      {open && (
        <div className="nav-group-items">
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
        </div>
      )}
    </div>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const items = menu.filter((item) => {
    if (!item.roles.includes(user.role)) return false;
    if (user.role === "admin") return true;
    if (!item.positions) return true;

    return item.positions.some((position) =>
      user.positions?.includes(position),
    );
  });

  const standalone = items.filter((item) => !item.group);
  const groups = GROUPS.map((group) => ({
    ...group,
    items: items.filter((item) => item.group === group.id),
  })).filter((group) => group.items.length > 0);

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
          {standalone.map((item) => (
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

          {groups.map((group) => (
            <NavGroup
              key={group.id}
              group={group}
              items={group.items}
              pathname={location.pathname}
            />
          ))}
        </nav>

        <NavLink
          to="/guide"
          className={({ isActive }) =>
            isActive ? "nav-link nav-guide active" : "nav-link nav-guide"
          }
        >
          Panduan Penggunaan
        </NavLink>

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
            <NotificationBell />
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
