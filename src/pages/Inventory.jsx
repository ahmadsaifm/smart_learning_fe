import { useEffect, useState } from "react";
import { api } from "../api";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

const LOCATIONS = [
  { value: "school", label: "Sekolah" },
  { value: "class", label: "Kelas" },
];

const CONDITIONS = [
  { value: "good", label: "Baik" },
  { value: "minor_damage", label: "Rusak ringan" },
  { value: "broken", label: "Rusak berat" },
];

const CONDITION_PILL = {
  good: "student",
  minor_damage: "teacher",
  broken: "danger",
};

const emptyForm = {
  code: "",
  name: "",
  category: "",
  locationType: "school",
  classId: "",
  quantity: "1",
  condition: "good",
  acquiredAt: "",
  note: "",
};

function locationLabel(value) {
  return LOCATIONS.find((item) => item.value === value)?.label || value;
}

function conditionLabel(value) {
  return CONDITIONS.find((item) => item.value === value)?.label || value;
}

function localDateInput(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const pad = (number) => String(number).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
}

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [classes, setClasses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [conditionFilter, setConditionFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [itemList, classList, summaryData] = await Promise.all([
        api.inventoryItems(),
        api.classes(),
        api.monitoringInventory(),
      ]);

      setItems(itemList);
      setClasses(classList);
      setSummary(summaryData.summary);
    } catch (err) {
      setError(err.message);
    }
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEdit(item) {
    setError("");
    setNotice("");
    setEditingId(item.id);
    setForm({
      code: item.code || "",
      name: item.name || "",
      category: item.category || "",
      locationType: item.locationType || "school",
      classId: item.classId || "",
      quantity: String(item.quantity ?? 1),
      condition: item.condition || "good",
      acquiredAt: localDateInput(item.acquiredAt),
      note: item.note || "",
    });
    setShowForm(true);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(false);
  }

  function openCreate() {
    setError("");
    setNotice("");
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const payload = {
        code: form.code,
        name: form.name,
        category: form.category,
        locationType: form.locationType,
        classId: form.locationType === "class" ? form.classId : "",
        quantity: Number(form.quantity),
        condition: form.condition,
        acquiredAt: form.acquiredAt || null,
        note: form.note,
      };

      if (editingId) {
        await api.updateInventoryItem(editingId, payload);
        setNotice("Barang inventaris diperbarui.");
      } else {
        await api.createInventoryItem(payload);
        setNotice("Barang inventaris ditambahkan.");
      }

      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Hapus barang ${item.name} (${item.code})?`,
    );

    if (!confirmed) return;

    try {
      await api.deleteInventoryItem(item.id);
      setNotice("Barang inventaris dihapus.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const query = search.trim().toLowerCase();
  const classOptions = [
    ...new Set(
      items.map((item) => item.class?.name).filter(Boolean),
    ),
  ];
  const filteredItems = items.filter((item) => {
    if (locationFilter && item.locationType !== locationFilter) return false;
    if (conditionFilter && item.condition !== conditionFilter) return false;
    if (classFilter && item.class?.name !== classFilter) return false;
    if (!query) return true;

    return [
      item.code,
      item.name,
      item.category,
      item.note,
      item.class?.name,
      locationLabel(item.locationType),
      conditionLabel(item.condition),
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const summaryCards = summary
    ? [
        { label: "Total barang", value: summary.totalQuantity },
        { label: "Kondisi baik", value: summary.byCondition.good },
        { label: "Rusak ringan", value: summary.byCondition.minor_damage },
        { label: "Rusak berat", value: summary.byCondition.broken },
        { label: "Lokasi sekolah", value: summary.byLocation.school },
        { label: "Lokasi kelas", value: summary.byLocation.class },
      ]
    : [];

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleItems = filteredItems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Inventaris</h2>
          <p className="muted">
            Kelola daftar barang sekolah dan kelas beserta kondisi dan
            jumlahnya
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {summary && (
        <section className="stat-grid">
          {summaryCards.map((card) => (
            <div className="stat-card" key={card.label}>
              <span className="stat-label">{card.label}</span>
              <strong>{card.value}</strong>
            </div>
          ))}
        </section>
      )}

      {showForm && (
        <Modal
          title={editingId ? "Ubah barang" : "Tambah barang"}
          onClose={cancelEdit}
          wide
        >
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
          <label className="field">
            <span>Kode barang</span>
            <input
              name="code"
              value={form.code}
              onChange={updateField}
              placeholder="Contoh: INV-001"
              required
            />
          </label>

          <label className="field">
            <span>Nama barang</span>
            <input
              name="name"
              value={form.name}
              onChange={updateField}
              placeholder="Contoh: Proyektor"
              required
            />
          </label>

          <label className="field">
            <span>Kategori (opsional)</span>
            <input
              name="category"
              value={form.category}
              onChange={updateField}
              placeholder="Contoh: Elektronik"
            />
          </label>

          <label className="field">
            <span>Lokasi</span>
            <select
              name="locationType"
              value={form.locationType}
              onChange={updateField}
            >
              {LOCATIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          {form.locationType === "class" && (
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
          )}

          <label className="field">
            <span>Jumlah</span>
            <input
              type="number"
              name="quantity"
              min="1"
              value={form.quantity}
              onChange={updateField}
              required
            />
          </label>

          <label className="field">
            <span>Kondisi</span>
            <select
              name="condition"
              value={form.condition}
              onChange={updateField}
            >
              {CONDITIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Tanggal perolehan (opsional)</span>
            <input
              type="date"
              name="acquiredAt"
              value={form.acquiredAt}
              onChange={updateField}
            />
          </label>

          <label className="field span-2">
            <span>Catatan (opsional)</span>
            <textarea
              name="note"
              value={form.note}
              onChange={updateField}
              rows={2}
              placeholder="Contoh: disimpan di ruang rapat"
            />
          </label>
        </div>

        <div className="form-actions">
          {editingId && (
            <button
              type="button"
              className="btn ghost"
              onClick={cancelEdit}
              style={{ marginRight: 8 }}
            >
              Batal
            </button>
          )}
          <button type="submit" className="btn primary" disabled={saving}>
            {saving
              ? "Menyimpan…"
              : editingId
                ? "Simpan perubahan"
                : "Simpan barang"}
          </button>
        </div>
          </form>
        </Modal>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Daftar barang</h3>
          <div className="head-badges">
            <span className="badge">{filteredItems.length} barang</span>
            <button
              type="button"
              className="btn small primary"
              onClick={openCreate}
            >
              Tambah barang
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            className="filter-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kode, nama, atau kategori"
            aria-label="Cari barang"
          />

          <select
            className="filter-input"
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
            aria-label="Filter lokasi"
          >
            <option value="">Semua lokasi</option>
            {LOCATIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            className="filter-input"
            value={conditionFilter}
            onChange={(event) => setConditionFilter(event.target.value)}
            aria-label="Filter kondisi"
          >
            <option value="">Semua kondisi</option>
            {CONDITIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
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

        {items.length === 0 ? (
          <p className="muted">Belum ada barang inventaris.</p>
        ) : filteredItems.length === 0 ? (
          <p className="muted">Tidak ada barang yang sesuai filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama</th>
                  <th>Lokasi</th>
                  <th>Jumlah</th>
                  <th>Kondisi</th>
                  <th>Diperoleh</th>
                  <th>Catatan</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="mono">{item.code}</span>
                    </td>
                    <td>
                      <strong>{item.name}</strong>
                      {item.category && (
                        <small className="cell-sub">{item.category}</small>
                      )}
                    </td>
                    <td>
                      {item.locationType === "class"
                        ? `Kelas · ${item.class?.name || "-"}`
                        : "Sekolah"}
                    </td>
                    <td>{item.quantity}</td>
                    <td>
                      <span
                        className={`role-pill ${
                          CONDITION_PILL[item.condition] || "admin"
                        }`}
                      >
                        {conditionLabel(item.condition)}
                      </span>
                    </td>
                    <td>
                      {item.acquiredAt
                        ? new Date(item.acquiredAt).toLocaleDateString(
                            "id-ID",
                            { dateStyle: "medium" },
                          )
                        : "-"}
                    </td>
                    <td>{item.note || "-"}</td>
                    <td className="cell-action">
                      <button
                        type="button"
                        className="btn small"
                        onClick={() => startEdit(item)}
                      >
                        Ubah
                      </button>{" "}
                      <button
                        type="button"
                        className="btn small danger"
                        onClick={() => handleDelete(item)}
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
          total={filteredItems.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </section>
    </div>
  );
}
