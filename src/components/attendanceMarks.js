export const ATTENDANCE_LEGEND = [
  { tone: "present", label: "Hadir" },
  { tone: "late", label: "Terlambat" },
  { tone: "excused", label: "Izin" },
  { tone: "absent", label: "Alpa" },
];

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

export function buildAttendanceMarks(counts = {}) {
  const marks = {};

  for (const [key, entry] of Object.entries(counts)) {
    const active = ATTENDANCE_LEGEND.filter(
      (item) => (entry[item.tone] || 0) > 0,
    ).map((item) => ({
      tone: item.tone,
      label: item.label,
      count: entry[item.tone],
    }));

    if (active.length > 0) marks[key] = active;
  }

  return marks;
}
