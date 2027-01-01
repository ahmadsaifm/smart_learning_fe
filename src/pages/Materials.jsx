import { useEffect, useRef, useState } from "react";
import { api, formatDate, uploadFile } from "../api";
import { useAuth } from "../auth";
import CalendarPanel from "../components/CalendarPanel";
import { currentMonth, localDateKey } from "../components/Calendar";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

const emptyForm = {
  teachingId: "",
  title: "",
  description: "",
  fileUrl: "",
};

export default function Materials() {
  const { user } = useAuth();
  const canCreate = user.role !== "student";

  const [materials, setMaterials] = useState([]);
  const [teachings, setTeachings] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [materialList, teachingList] = await Promise.all([
        api.materials(),
        canCreate ? api.teachings() : Promise.resolve([]),
      ]);

      setMaterials(materialList);
      setTeachings(
        user.role === "teacher"
          ? teachingList.filter(
              (teaching) => teaching.teacher?.userId === user.id,
            )
          : teachingList,
      );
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
      let fileUrl = form.fileUrl;

      if (file) {
        const uploaded = await uploadFile(file);
        fileUrl = uploaded.url;
      }

      await api.createMaterial({ ...form, fileUrl });
      setForm(emptyForm);
      setFile(null);
      setShowForm(false);

      if (fileInput.current) fileInput.current.value = "";

      setNotice("Materi berhasil ditambahkan.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const query = search.trim().toLowerCase();
  const classOptions = [
    ...new Set(
      materials.map((item) => item.teaching?.class?.name).filter(Boolean),
    ),
  ];
  const subjectOptions = [
    ...new Set(
      materials.map((item) => item.teaching?.subject?.name).filter(Boolean),
    ),
  ];
  const uploadCounts = materials.reduce((accumulator, item) => {
    const key = localDateKey(item.createdAt);

    if (!key) return accumulator;

    accumulator[key] = (accumulator[key] || 0) + 1;

    return accumulator;
  }, {});
  const calendarMarks = Object.fromEntries(
    Object.entries(uploadCounts).map(([key, count]) => [
      key,
      [{ tone: "accent", label: "Materi", count }],
    ]),
  );
  const filteredMaterials = materials.filter((material) => {
    if (dateFilter && localDateKey(material.createdAt) !== dateFilter) {
      return false;
    }

    if (classFilter && material.teaching?.class?.name !== classFilter) {
      return false;
    }

    if (
      subjectFilter &&
      material.teaching?.subject?.name !== subjectFilter
    ) {
      return false;
    }

    if (!query) return true;

    return [
      material.title,
      material.description,
      material.teaching?.subject?.name,
      material.teaching?.class?.name,
      material.teaching?.teacher?.user?.name,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  function openCreate() {
    setError("");
    setNotice("");
    setForm(emptyForm);
    setFile(null);

    if (fileInput.current) fileInput.current.value = "";

    setShowForm(true);
  }

  function closeForm() {
    setForm(emptyForm);
    setFile(null);

    if (fileInput.current) fileInput.current.value = "";

    setShowForm(false);
  }

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMaterials.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const visibleMaterials = filteredMaterials.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Materi</h2>
          <p className="muted">
            {canCreate
              ? "Bagikan materi untuk pengajaran yang Anda ampu"
              : "Materi yang dibagikan guru untuk kelas Anda"}
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <div className="side-layout">
        <CalendarPanel
          className="calendar-side"
          title="Kalender materi"
          badge={dateFilter ? undefined : month}
          action={
            dateFilter ? (
              <button
                type="button"
                className="btn small"
                onClick={() => setDateFilter("")}
              >
                Semua tanggal
              </button>
            ) : null
          }
          month={month}
          onMonthChange={setMonth}
          selectedDate={dateFilter}
          onSelectDate={(value) =>
            setDateFilter((previous) => (previous === value ? "" : value))
          }
          marks={calendarMarks}
          legend={[{ tone: "accent", label: "Tanggal unggah materi" }]}
        />

        <div className="stack side-main">
      {canCreate && showForm && (
        <Modal title="Tambah materi" onClose={closeForm} wide>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
            <label className="field span-2">
              <span>Pengajaran</span>
              <select
                name="teachingId"
                value={form.teachingId}
                onChange={updateField}
                required
              >
                <option value="">Pilih pengajaran</option>
                {teachings.map((teaching) => (
                  <option key={teaching.id} value={teaching.id}>
                    {teaching.subject?.name} · {teaching.class?.name} ·{" "}
                    {teaching.teacher?.user?.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field span-2">
              <span>Judul</span>
              <input
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="Contoh: Ringkasan Bab 2"
                required
              />
            </label>

            <label className="field span-2">
              <span>Deskripsi</span>
              <textarea
                name="description"
                value={form.description}
                onChange={updateField}
                rows={3}
                placeholder="Penjelasan singkat materi"
              />
            </label>

            <label className="field span-2">
              <span>Link file (opsional)</span>
              <input
                name="fileUrl"
                value={form.fileUrl}
                onChange={updateField}
                placeholder="https://…"
              />
            </label>

            <label className="field span-2">
              <span>Upload file (opsional, maks 20 MB)</span>
              <input
                type="file"
                ref={fileInput}
                onChange={(event) =>
                  setFile(event.target.files?.[0] || null)
                }
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Menyimpan…" : "Simpan materi"}
            </button>
          </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar materi</h3>
          <div className="head-badges">
            <span className="badge">{filteredMaterials.length} materi</span>
            {canCreate && (
              <button
                type="button"
                className="btn small primary"
                onClick={openCreate}
              >
                Tambah materi
              </button>
            )}
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul materi"
            aria-label="Cari materi"
          />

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

          <select
            className="filter-input"
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
            aria-label="Filter mata pelajaran"
          >
            <option value="">Semua mapel</option>
            {subjectOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {materials.length === 0 ? (
          <p className="muted">Belum ada materi.</p>
        ) : filteredMaterials.length === 0 ? (
          <p className="muted">Tidak ada materi yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Judul</th>
                  <th>Mapel</th>
                  <th>Kelas</th>
                  <th>Guru</th>
                  <th>Dibuat</th>
                  <th>File</th>
                </tr>
              </thead>
              <tbody>
                {visibleMaterials.map((material) => (
                  <tr key={material.id}>
                    <td>
                      <strong>{material.title}</strong>
                      {material.description && (
                        <small className="cell-sub">
                          {material.description}
                        </small>
                      )}
                    </td>
                    <td>{material.teaching?.subject?.name}</td>
                    <td>{material.teaching?.class?.name}</td>
                    <td>{material.teaching?.teacher?.user?.name}</td>
                    <td>{formatDate(material.createdAt)}</td>
                    <td>
                      {material.fileUrl ? (
                        <a
                          className="link"
                          href={material.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Buka
                        </a>
                      ) : (
                        "-"
                      )}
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
          total={filteredMaterials.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>
        </div>
      </div>
    </div>
  );
}
