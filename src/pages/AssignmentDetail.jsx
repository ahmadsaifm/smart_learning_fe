import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDate } from "../api";
import { useAuth } from "../auth";

export default function AssignmentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const isStaff = user.role !== "student";

  const [assignment, setAssignment] = useState(null);
  const [scores, setScores] = useState({});
  const [fileUrl, setFileUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load();
  }, [id]);

  async function load() {
    try {
      setAssignment(await api.assignment(id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveScore(submissionId) {
    setError("");
    setNotice("");
    setBusy(true);

    try {
      const score = Number(scores[submissionId]);

      if (Number.isNaN(score)) throw new Error("Nilai harus berupa angka");

      await api.scoreSubmission(submissionId, score);
      setNotice("Nilai berhasil disimpan.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitAssignment(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);

    try {
      await api.createSubmission({
        assignmentId: id,
        studentId: user.student?.id,
        fileUrl,
      });

      setFileUrl("");
      setNotice("Tugas berhasil dikumpulkan.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!assignment) {
    return (
      <div className="stack">
        {error && <div className="alert error">{error}</div>}
        {!error && <p className="muted">Memuat tugas…</p>}
      </div>
    );
  }

  const mySubmission = assignment.submissions?.find(
    (submission) => submission.student?.id === user.student?.id,
  );

  return (
    <div className="stack">
      <Link className="link" to="/assignments">
        ← Kembali ke daftar tugas
      </Link>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>{assignment.title}</h2>
            <p className="muted">
              {assignment.teaching?.subject?.name} ·{" "}
              {assignment.teaching?.class?.name} ·{" "}
              {assignment.teaching?.teacher?.user?.name}
            </p>
          </div>
          <span className="badge">
            Deadline {formatDate(assignment.deadline)}
          </span>
        </div>

        <p className="description">
          {assignment.description || "Tidak ada deskripsi."}
        </p>

        {assignment.fileUrl && (
          <a
            className="link"
            href={assignment.fileUrl}
            target="_blank"
            rel="noreferrer"
          >
            Buka lampiran tugas
          </a>
        )}
      </section>

      {!isStaff && (
        <section className="panel">
          <h3 className="panel-title">Pengumpulan</h3>

          {mySubmission ? (
            <div className="submission-box">
              <p>
                Status: <strong>Sudah dikumpulkan</strong> pada{" "}
                {formatDate(mySubmission.submittedAt)}
              </p>
              {mySubmission.fileUrl && (
                <a
                  className="link"
                  href={mySubmission.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Lihat file yang dikirim
                </a>
              )}
              <p>
                Nilai:{" "}
                <strong>
                  {mySubmission.score === null ||
                  mySubmission.score === undefined
                    ? "Belum dinilai"
                    : mySubmission.score}
                </strong>
              </p>
            </div>
          ) : (
            <form className="inline-form" onSubmit={submitAssignment}>
              <label className="field grow">
                <span>Link file jawaban</span>
                <input
                  value={fileUrl}
                  onChange={(event) => setFileUrl(event.target.value)}
                  placeholder="https://drive.google.com/…"
                  required
                />
              </label>
              <button type="submit" className="btn primary" disabled={busy}>
                {busy ? "Mengirim…" : "Kumpulkan"}
              </button>
            </form>
          )}
        </section>
      )}

      {isStaff && (
        <section className="panel">
          <div className="panel-head">
            <h3>Pengumpulan siswa</h3>
            <span className="badge">
              {assignment.submissions?.length || 0} pengumpulan
            </span>
          </div>

          {!assignment.submissions?.length ? (
            <p className="muted">Belum ada siswa yang mengumpulkan.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Siswa</th>
                    <th>Kelas</th>
                    <th>Dikumpulkan</th>
                    <th>File</th>
                    <th>Nilai</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {assignment.submissions.map((submission) => (
                    <tr key={submission.id}>
                      <td>
                        <strong>{submission.student?.user?.name}</strong>
                      </td>
                      <td>{submission.student?.class?.name || "-"}</td>
                      <td>{formatDate(submission.submittedAt)}</td>
                      <td>
                        {submission.fileUrl ? (
                          <a
                            className="link"
                            href={submission.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Buka
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>
                        <input
                          className="score-input"
                          type="number"
                          min="0"
                          max="100"
                          value={
                            scores[submission.id] ??
                            submission.score ??
                            ""
                          }
                          onChange={(event) =>
                            setScores({
                              ...scores,
                              [submission.id]: event.target.value,
                            })
                          }
                        />
                      </td>
                      <td className="cell-action">
                        <button
                          type="button"
                          className="btn small"
                          disabled={busy}
                          onClick={() => saveScore(submission.id)}
                        >
                          Simpan
                        </button>
                      </td>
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
