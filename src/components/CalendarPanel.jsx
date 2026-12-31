import Calendar from "./Calendar";

export default function CalendarPanel({
  title = "Kalender",
  badge,
  action,
  month,
  onMonthChange,
  selectedDate,
  onSelectDate,
  marks,
  legend,
  className = "",
}) {
  return (
    <section
      className={`panel calendar-panel${className ? ` ${className}` : ""}`}
    >
      <div className="panel-head">
        <h3>{title}</h3>
        {action || (badge && <span className="badge">{badge}</span>)}
      </div>

      <Calendar
        month={month}
        onMonthChange={onMonthChange}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        marks={marks}
        legend={legend}
      />
    </section>
  );
}
