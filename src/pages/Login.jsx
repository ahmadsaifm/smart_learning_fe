import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import ThemeToggle from "../components/ThemeToggle";

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <ThemeToggle className="login-theme-toggle" />

      <div className="login-shell">
        <section className="login-intro">
          <div className="brand login-brand">
            <span className="brand-mark">SS</span>
            <div>
              <strong>Smart School</strong>
              <small>Administrasi & KBM</small>
            </div>
          </div>

          <h1>Administrasi sekolah dan kegiatan belajar dalam satu sistem</h1>

          <p className="login-copy">
            Materi, tugas, absensi, jurnal mengajar, nilai, sampai rekap rapor
            tercatat di tempat yang sama.
          </p>

          <div className="ledger-card" aria-hidden="true">
            <div className="ledger-head">
              <span>X IPA 1 · Matematika</span>
              <span>2026/2027</span>
            </div>
            <ul className="ledger-list">
              <li>
                <span>Andi Pratama</span>
                <span>88</span>
              </li>
              <li>
                <span>Bunga Lestari</span>
                <span>92</span>
              </li>
              <li>
                <span>Citra Dewi</span>
                <span>–</span>
              </li>
            </ul>
            <div className="ledger-total">
              <span>Rata-rata</span>
              <span>90</span>
            </div>
          </div>
        </section>

        <form className="login-card" onSubmit={handleSubmit}>
          <h2>Masuk</h2>
          <p className="muted">
            Gunakan email dan password dari administrator sekolah
          </p>

          {error && <div className="alert error">{error}</div>}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@sekolah.sch.id"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Memproses…" : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
