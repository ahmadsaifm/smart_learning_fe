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
  const [showPassword, setShowPassword] = useState(false);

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
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={
                  showPassword
                    ? "Sembunyikan password"
                    : "Tampilkan password"
                }
                aria-pressed={showPassword}
                title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                    <line x1="2" y1="2" x2="22" y2="22" />
                  </svg>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>

          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Memproses…" : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
