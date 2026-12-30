import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDate, uploadFile } from "../api";
import { useAuth } from "../auth";

const EMPTY_QUESTION = {
  type: "multiple_choice",
  question: "",
  options: "",
  correctAnswer: "",
  points: 1,
};

export default function AssignmentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const isStaff = user.role !== "student";

  const [assignment, setAssignment] = useState(null);
  const [testAnswers, setTestAnswers] = useState({});
  const [answerText, setAnswerText] = useState("");
  const [file, setFile] = useState(null);
  const [scoreInputs, setScoreInputs] = useState({});
  const [feedbackInputs, setFeedbackInputs] = useState({});
  const [answerScores, setAnswerScores] = useState({});
  const [questionForm, setQuestionForm] = useState(EMPTY_QUESTION);
  const [subSearch, setSubSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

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

  function questionById(questionId) {
    return assignment?.questions?.find((question) => question.id === questionId);
  }

  async function submitTest(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const answers = (assignment.questions || []).map((question) => ({
      questionId: question.id,
      answer: (testAnswers[question.id] || "").trim(),
    }));

    if (answers.some((answer) => !answer.answer)) {
      setError("Semua soal wajib dijawab");
      return;
    }

    setBusy(true);

    try {
      await api.createSubmission({
        assignmentId: id,
        studentId: user.student?.id,
        answers,
      });
      setNotice("Jawaban berhasil dikumpulkan.");
      setTestAnswers({});
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitFile(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!file && !answerText.trim()) {
      setError("Unggah file atau isi jawaban teks");
      return;
    }

    setBusy(true);

    try {
      let fileUrl;

      if (file) {
        const uploaded = await uploadFile(file);
        fileUrl = uploaded.url;
      }

      await api.createSubmission({
        assignmentId: id,
        studentId: user.student?.id,
        fileUrl,
        answerText: answerText.trim() || undefined,
      });

      setFile(null);
      setAnswerText("");

      if (fileInput.current) fileInput.current.value = "";

      setNotice("Tugas berhasil dikumpulkan.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function addQuestion(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const options = questionForm.options
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      type: questionForm.type,
      question: questionForm.question,
      points: Number(questionForm.points) || 1,
      order: (assignment.questions?.length || 0) + 1,
    };

    if (questionForm.type === "multiple_choice") {
      payload.options = options;
      payload.correctAnswer = questionForm.correctAnswer.trim();
    }

    try {
      await api.createQuestion(id, payload);
      setQuestionForm(EMPTY_QUESTION);
      setNotice("Soal ditambahkan.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteQuestion(question) {
    if (!window.confirm("Hapus soal ini?")) return;

    try {
      await api.deleteQuestion(id, question.id);
      setNotice("Soal dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveAnswerScore(submission, answer) {
    const value = answerScores[answer.id] ?? answer.finalScore ?? "";

    if (value === "") {
      setError("Isi nilai jawaban terlebih dahulu");
      return;
    }

    setBusy(true);

    try {
      await api.gradeAnswer(submission.id, answer.id, Number(value));
      setNotice("Nilai jawaban disimpan.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveReview(submission) {
    const scoreValue = scoreInputs[submission.id];
    const feedbackValue =
      feedbackInputs[submission.id] ?? submission.feedback ?? "";
    const parsedScore =
      scoreValue === "" || scoreValue === undefined
        ? undefined
        : Number(scoreValue);

    if (parsedScore === undefined && !String(feedbackValue).trim()) {
      setError("Isi nilai atau komentar terlebih dahulu");
      return;
    }

    setBusy(true);

    try {
      await api.scoreSubmission(submission.id, parsedScore, feedbackValue);
      setNotice("Penilaian disimpan.");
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

  const subQuery = subSearch.trim().toLowerCase();
  const filteredSubmissions = (assignment.submissions || []).filter(
    (submission) => {
      if (!subQuery) return true;

      return [submission.student?.user?.name, submission.student?.class?.name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(subQuery));
    },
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
          <div className="head-badges">
            <span className="badge">
              {assignment.type === "test" ? "Tes" : "File"}
            </span>
            <span className="badge">
              Deadline {formatDate(assignment.deadline)}
            </span>
          </div>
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

      {isStaff && assignment.type === "test" && (
        <section className="panel">
          <div className="panel-head">
            <h3>Soal</h3>
            <span className="badge">
              {assignment.questions?.length || 0} soal
            </span>
          </div>

          {assignment.questions?.length > 0 && (
            <ol className="question-list">
              {assignment.questions.map((question) => (
                <li key={question.id}>
                  <div>
                    <strong>{question.question}</strong>
                    <small>
                      {question.type === "multiple_choice"
                        ? `Pilihan ganda · ${question.points} poin · kunci: ${question.correctAnswer}`
                        : `Esai · ${question.points} poin`}
                    </small>
                    {question.options?.length > 0 && (
                      <p className="muted">{question.options.join(" · ")}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn small danger"
                    onClick={() => deleteQuestion(question)}
                  >
                    Hapus
                  </button>
                </li>
              ))}
            </ol>
          )}

          <form className="question-form" onSubmit={addQuestion}>
            <h4>Tambah soal</h4>

            <div className="form-grid">
              <label className="field">
                <span>Tipe soal</span>
                <select
                  value={questionForm.type}
                  onChange={(event) =>
                    setQuestionForm({
                      ...questionForm,
                      type: event.target.value,
                    })
                  }
                >
                  <option value="multiple_choice">Pilihan ganda</option>
                  <option value="essay">Esai</option>
                </select>
              </label>

              <label className="field">
                <span>Poin</span>
                <input
                  type="number"
                  min="1"
                  value={questionForm.points}
                  onChange={(event) =>
                    setQuestionForm({
                      ...questionForm,
                      points: event.target.value,
                    })
                  }
                />
              </label>

              <label className="field span-2">
                <span>Pertanyaan</span>
                <textarea
                  rows={2}
                  value={questionForm.question}
                  onChange={(event) =>
                    setQuestionForm({
                      ...questionForm,
                      question: event.target.value,
                    })
                  }
                  required
                />
              </label>

              {questionForm.type === "multiple_choice" && (
                <>
                  <label className="field">
                    <span>Opsi (satu per baris)</span>
                    <textarea
                      rows={3}
                      value={questionForm.options}
                      onChange={(event) =>
                        setQuestionForm({
                          ...questionForm,
                          options: event.target.value,
                        })
                      }
                      placeholder={"Opsi A\nOpsi B\nOpsi C"}
                      required
                    />
                  </label>

                  <label className="field">
                    <span>Kunci jawaban</span>
                    <input
                      value={questionForm.correctAnswer}
                      onChange={(event) =>
                        setQuestionForm({
                          ...questionForm,
                          correctAnswer: event.target.value,
                        })
                      }
                      placeholder="Harus sama dengan salah satu opsi"
                      required
                    />
                  </label>
                </>
              )}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn primary">
                Tambah soal
              </button>
            </div>
          </form>
        </section>
      )}

      {!isStaff && !mySubmission && assignment.type === "test" && (
        <form className="panel" onSubmit={submitTest}>
          <h3 className="panel-title">Kerjakan soal</h3>

          {assignment.questions?.map((question, index) => (
            <div className="question-block" key={question.id}>
              <p className="question-title">
                {index + 1}. {question.question}
                <span className="badge">{question.points} poin</span>
              </p>

              {question.type === "multiple_choice" ? (
                (question.options || []).map((option) => (
                  <label className="option-row" key={option}>
                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      value={option}
                      checked={testAnswers[question.id] === option}
                      onChange={() =>
                        setTestAnswers({
                          ...testAnswers,
                          [question.id]: option,
                        })
                      }
                    />
                    <span>{option}</span>
                  </label>
                ))
              ) : (
                <textarea
                  rows={4}
                  value={testAnswers[question.id] || ""}
                  onChange={(event) =>
                    setTestAnswers({
                      ...testAnswers,
                      [question.id]: event.target.value,
                    })
                  }
                  placeholder="Tulis jawabanmu di sini"
                />
              )}
            </div>
          ))}

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? "Mengirim…" : "Kumpulkan jawaban"}
            </button>
          </div>
        </form>
      )}

      {!isStaff && !mySubmission && assignment.type === "file" && (
        <form className="panel" onSubmit={submitFile}>
          <h3 className="panel-title">Pengumpulan</h3>

          <div className="form-grid">
            <label className="field span-2">
              <span>Upload file jawaban (maks 20 MB)</span>
              <input
                type="file"
                ref={fileInput}
                onChange={(event) =>
                  setFile(event.target.files?.[0] || null)
                }
              />
            </label>

            <label className="field span-2">
              <span>Atau tulis jawaban</span>
              <textarea
                rows={4}
                value={answerText}
                onChange={(event) => setAnswerText(event.target.value)}
                placeholder="Jawaban diketik langsung"
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? "Mengirim…" : "Kumpulkan"}
            </button>
          </div>
        </form>
      )}

      {!isStaff && mySubmission && (
        <section className="panel">
          <h3 className="panel-title">Pengumpulan saya</h3>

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
              Buka file jawaban
            </a>
          )}

          {mySubmission.answerText && (
            <p className="description">{mySubmission.answerText}</p>
          )}

          {assignment.type === "test" && (
            <ul className="answer-list">
              {mySubmission.answers?.map((answer) => {
                const question = questionById(answer.questionId);

                return (
                  <li key={answer.id}>
                    <strong>{question?.question}</strong>
                    <span>Jawaban: {answer.answer}</span>
                    <span>
                      Nilai:{" "}
                      {answer.finalScore ?? answer.autoScore ?? "Belum dinilai"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <p>
            Nilai akhir:{" "}
            <strong>
              {mySubmission.score === null ||
              mySubmission.score === undefined
                ? "Belum dinilai"
                : mySubmission.score}
            </strong>
          </p>

          {mySubmission.feedback && (
            <p className="feedback">
              Komentar guru: {mySubmission.feedback}
            </p>
          )}
        </section>
      )}

      {isStaff && (
        <section className="panel">
          <div className="panel-head">
            <h3>Pengumpulan siswa</h3>
            <span className="badge">
              {filteredSubmissions.length} pengumpulan
            </span>
          </div>

          <div className="filter-bar">
            <input
              className="filter-input"
              value={subSearch}
              onChange={(event) => setSubSearch(event.target.value)}
              placeholder="Cari nama siswa"
              aria-label="Cari pengumpulan siswa"
            />
          </div>

          {!assignment.submissions?.length ? (
            <p className="muted">Belum ada siswa yang mengumpulkan.</p>
          ) : filteredSubmissions.length === 0 ? (
            <p className="muted">Tidak ada siswa yang sesuai pencarian.</p>
          ) : (
            <div className="submission-list">
              {filteredSubmissions.map((submission) => (
                <div className="submission-card" key={submission.id}>
                  <div className="submission-head">
                    <div>
                      <strong>{submission.student?.user?.name}</strong>
                      <small>
                        {submission.student?.class?.name || "-"} ·{" "}
                        {formatDate(submission.submittedAt)}
                      </small>
                    </div>
                    <span className="badge">
                      Nilai:{" "}
                      {submission.score === null ||
                      submission.score === undefined
                        ? "Belum"
                        : submission.score}
                    </span>
                  </div>

                  {submission.fileUrl && (
                    <a
                      className="link"
                      href={submission.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Buka file jawaban
                    </a>
                  )}

                  {submission.answerText && (
                    <p className="description">{submission.answerText}</p>
                  )}

                  {assignment.type === "test" &&
                    submission.answers?.map((answer) => {
                      const question = questionById(answer.questionId);

                      return (
                        <div className="answer-row" key={answer.id}>
                          <div>
                            <strong>{question?.question}</strong>
                            <small>Jawaban: {answer.answer}</small>
                            <small>
                              Auto:{" "}
                              {answer.autoScore === null ||
                              answer.autoScore === undefined
                                ? "-"
                                : answer.autoScore}
                            </small>
                          </div>

                          <div className="answer-grade">
                            <input
                              type="number"
                              min="0"
                              max={question?.points || 100}
                              className="score-input"
                              value={
                                answerScores[answer.id] ??
                                answer.finalScore ??
                                ""
                              }
                              onChange={(event) =>
                                setAnswerScores({
                                  ...answerScores,
                                  [answer.id]: event.target.value,
                                })
                              }
                            />
                            <button
                              type="button"
                              className="btn small"
                              disabled={busy}
                              onClick={() =>
                                saveAnswerScore(submission, answer)
                              }
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      );
                    })}

                  <div className="review-row">
                    <label className="field">
                      <span>Nilai akhir</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={
                          scoreInputs[submission.id] ??
                          submission.score ??
                          ""
                        }
                        onChange={(event) =>
                          setScoreInputs({
                            ...scoreInputs,
                            [submission.id]: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="field grow">
                      <span>Komentar</span>
                      <textarea
                        rows={2}
                        value={
                          feedbackInputs[submission.id] ??
                          submission.feedback ??
                          ""
                        }
                        onChange={(event) =>
                          setFeedbackInputs({
                            ...feedbackInputs,
                            [submission.id]: event.target.value,
                          })
                        }
                        placeholder="Komentar untuk siswa"
                      />
                    </label>

                    <button
                      type="button"
                      className="btn primary"
                      disabled={busy}
                      onClick={() => saveReview(submission)}
                    >
                      Simpan penilaian
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
