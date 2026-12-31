const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function pad(value) {
  return String(value).padStart(2, "0");
}

export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
}

export function localDateKey(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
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

export default function Calendar({
  month,
  onMonthChange,
  selectedDate,
  onSelectDate,
  marks = {},
  legend = [],
}) {
  const { year, monthIndex } = splitMonth(month);
  const firstDay = new Date(year, monthIndex, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const todayKey = localDateKey(new Date());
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
          const activeMarkers = marks[key] || [];
          const description = activeMarkers.length
            ? `${key}: ${activeMarkers
                .map((marker) =>
                  marker.count
                    ? `${marker.label} ${marker.count}`
                    : marker.label,
                )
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
                {activeMarkers.map((marker, markerIndex) => (
                  <span
                    key={`${marker.tone}-${markerIndex}`}
                    className={`calendar-dot ${marker.tone}`}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {legend.length > 0 && (
        <div className="calendar-legend">
          {legend.map((item) => (
            <span key={item.tone}>
              <span
                className={`calendar-dot ${item.tone}`}
                aria-hidden="true"
              />
              {item.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
