import { useEffect, useState } from "react";
import { api, formatDate, roleLabel } from "../api";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

const emptyForm = {
  name: "",
  email: "",
  password: "",
  role: "student",
  nip: "",
  nisn: "",
  phone: "",
  classId: "",
};

export default function Users() {
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [userList, classList] = await Promise.all([
        api.users(),
        api.classes(),
      ]);

      setUsers(userList);
      setClasses(classList);
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
      };

      if (form.role === "teacher") {
        payload.nip = form.nip;
        payload.phone = form.phone;
      }

      if (form.role === "student") {
        payload.nisn = form.nisn;
        payload.phone = form.phone;
        payload.classId = form.classId;
      }

      await api.createUser(payload);
      setForm(emptyForm);
      setShowForm(false);
      setNotice("Pengguna berhasil dibuat.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(user) {
    const confirmed = window.confirm(
      `Hapus pengguna ${user.name}? Tindakan ini tidak bisa dibatalkan.`,
    );

    if (!confirmed) return;

    try {
      await api.deleteUser(user.id);
      setNotice("Pengguna dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const classOptions = [
    ...new Set(
      users
        .map((item) => item.student?.class?.name)
        .filter(Boolean),
    ),
  ];
  const filteredUsers = users.filter((item) => {
    if (roleFilter && item.role !== roleFilter) return false;

    if (classFilter && item.student?.class?.name !== classFilter) {
      return false;
    }

    if (!query) return true;

    return [item.name, item.email, item.student?.nisn, item.teacher?.nip]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleUsers = filteredUsers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function openCreate() {
    setError("");
    setNotice("");
    setForm(emptyForm);
    setShowForm(true);
  }

  function closeForm() {
    setForm(emptyForm);
    setShowForm(false);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Pengguna</h2>
          <p className="muted">
            Kelola akun guru, siswa, dan administrator
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {showForm && (
        <Modal title="Tambah pengguna" onClose={closeForm} wide>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
          <label className="field">
            <span>Nama</span>
            <input
              name="name"
              value={form.name}
              onChange={updateField}
              required
            />
          </label>

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={updateField}
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={updateField}
              minLength={8}
              title="Minimal 8 karakter, mengandung huruf dan angka"
              required
            />
            <small className="cell-sub">
              Minimal 8 karakter, mengandung huruf dan angka
            </small>
          </label>

          <label className="field">
            <span>Peran</span>
            <select name="role" value={form.role} onChange={updateField}>
              <option value="student">Siswa</option>
              <option value="teacher">Guru</option>
              <option value="admin">Administrator</option>
              <option value="kepala_sekolah">Kepala Sekolah</option>
            </select>
          </label>

          {form.role === "teacher" && (
            <>
              <label className="field">
                <span>NIP</span>
                <input name="nip" value={form.nip} onChange={updateField} />
              </label>

              <label className="field">
                <span>Telepon</span>
                <input name="phone" value={form.phone} onChange={updateField} />
              </label>
            </>
          )}

          {form.role === "student" && (
            <>
              <label className="field">
                <span>NISN</span>
                <input name="nisn" value={form.nisn} onChange={updateField} />
              </label>

              <label className="field">
                <span>Kelas</span>
                <select
                  name="classId"
                  value={form.classId}
                  onChange={updateField}
                  required
                >
                  <option value="">Pilih kelas</option>
                  {classes.map((schoolClass) => (
                    <option key={schoolClass.id} value={schoolClass.id}>
                      {schoolClass.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Telepon</span>
                <input name="phone" value={form.phone} onChange={updateField} />
              </label>
            </>
          )}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan pengguna"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar pengguna</h3>
          <div className="head-badges">
            <span className="badge">{filteredUsers.length} akun</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Tambah pengguna
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama atau email"
            aria-label="Cari pengguna"
          />

          <select
            className="filter-input"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Filter peran"
          >
            <option value="">Semua peran</option>
            <option value="admin">Administrator</option>
            <option value="kepala_sekolah">Kepala Sekolah</option>
            <option value="teacher">Guru</option>
            <option value="student">Siswa</option>
          </select>

          <select
            className="filter-input"
            value={classFilter}
            onChange={(event) => setClassFilter(event.target.value)}
            aria-label="Filter kelas"
          >
            <option value="">Semua kelas</option>
            {classOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {filteredUsers.length === 0 ? (
          <p className="muted">Tidak ada pengguna yang sesuai filter.</p>
        ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Peran</th>
                <th>Detail</th>
                <th>Dibuat</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.name}</strong>
                    <small className="cell-sub">{user.email}</small>
                  </td>
                  <td>
                    <span className={`role-pill ${user.role}`}>
                      {roleLabel(user.role)}
                    </span>
                  </td>
                  <td>
                    {user.role === "student" && (
                      <span>
                        {user.student?.nisn || "-"} ·{" "}
                        {user.student?.class?.name || "tanpa kelas"}
                      </span>
                    )}
                    {user.role === "teacher" && (
                      <span>{user.teacher?.nip || "NIP belum diisi"}</span>
                    )}
                    {user.role === "admin" && <span>-</span>}
                  </td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td className="cell-action">
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={() => handleDelete(user)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}

        <Pagination
          page={safePage}
          pageCount={totalPages}
          total={filteredUsers.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>
    </div>
  );
}
