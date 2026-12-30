const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const DOT_ITEMS = [
  { key: "present", label: "Hadir" },
  { key: "late", label: "Terlambat" },
  { key: "excused", label: "Izin" },
  { key: "absent", label: "Alpa" },
];

function pad(value) {
  return String(value).padStart(2, "0");
}

function splitMonth(month) {
  const [year, monthNumber] = String(month).split("-").map(Number);

  return { year, monthIndex: monthNumber - 1 };
}

function shiftMonth(month, delta) {
  const { year, monthIndex } = splitMonth(month);
  const date = new Date(year, monthIndex + delta, 1);

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function countAttendanceByDate(records) {
  const counts = {};

  for (const record of records || []) {
    const key = String(record.date || "").slice(0, 10);

    if (!key) continue;

    const entry = counts[key] || {
      present: 0,
      late: 0,
      excused: 0,
      absent: 0,
    };

    if (entry[record.status] !== undefined) {
      entry[record.status] += 1;
    }

    counts[key] = entry;
  }

  return counts;
}

export default function AttendanceCalendar({
  month,
  onMonthChange,
  selectedDate,
  onSelectDate,
  counts = {},
}) {
  const { year, monthIndex } = splitMonth(month);
  const firstDay = new Date(year, monthIndex, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const todayKey = new Date().toISOString().slice(0, 10);
  const monthLabel = firstDay.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const cells = [];

  for (let index = 0; index < offset; index += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(day);
  }

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button
          type="button"
          className="btn small ghost"
          onClick={() => onMonthChange(shiftMonth(month, -1))}
          aria-label="Bulan sebelumnya"
        >
          ‹
        </button>

        <strong className="calendar-title">{monthLabel}</strong>

        <button
          type="button"
          className="btn small ghost"
          onClick={() => onMonthChange(shiftMonth(month, 1))}
          aria-label="Bulan berikutnya"
        >
          ›
        </button>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <span className="calendar-weekday" key={day}>
            {day}
          </span>
        ))}

        {cells.map((day, index) => {
          if (!day) {
            return (
              <span
                key={`empty-${index}`}
                className="calendar-day empty"
                aria-hidden="true"
              />
            );
          }

          const key = `${month}-${pad(day)}`;
          const entry = counts[key];
          const activeStatuses = entry
            ? DOT_ITEMS.filter((item) => (entry[item.key] || 0) > 0)
            : [];
          const description = entry
            ? `${key}: ${activeStatuses
                .map((item) => `${item.label} ${entry[item.key]}`)
                .join(", ")}`
            : key;
          const selected = selectedDate === key;

          return (
            <button
              key={key}
              type="button"
              className={`calendar-day${selected ? " selected" : ""}${
                key === todayKey ? " today" : ""
              }`}
              title={description}
              aria-label={description}
              aria-pressed={selected}
              onClick={() => onSelectDate(key)}
            >
              <span className="calendar-day-number">{day}</span>
              <span className="calendar-dots" aria-hidden="true">
                {activeStatuses.map((item) => (
                  <span
                    key={item.key}
                    className={`calendar-dot ${item.key}`}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="calendar-legend">
        {DOT_ITEMS.map((item) => (
          <span key={item.key}>
            <span
              className={`calendar-dot ${item.key}`}
              aria-hidden="true"
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
