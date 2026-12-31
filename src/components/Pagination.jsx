export default function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onChange,
}) {
  if (total <= pageSize) return null;

  return (
    <div className="pagination">
      <span className="muted">
        Halaman {page} dari {pageCount} · {total} data
      </span>

      <div className="pagination-actions">
        <button
          type="button"
          className="btn small"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          ‹ Sebelumnya
        </button>

        <button
          type="button"
          className="btn small"
          disabled={page >= pageCount}
          onClick={() => onChange(page + 1)}
        >
          Berikutnya ›
        </button>
      </div>
    </div>
  );
}
