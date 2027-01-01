const TOKEN_KEY = "smart-school-token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function uploadFile(file) {
  const form = new FormData();
  form.append("file", file);

  const token = getToken();
  const response = await fetch("/api/uploads", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || "Upload file gagal");
  }

  return payload.data;
}

function buildQuery(params) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, value);
    }
  }

  return query.toString();
}

export async function downloadReport(path, params, format) {
  const query = buildQuery({ ...params, format });
  const token = getToken();

  const response = await fetch(`/api${path}?${query}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || "Gagal mengunduh laporan");
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match ? match[1] : `laporan.${format}`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function request(path, { method = "GET", body, token = getToken() } = {}) {
  const headers = {};

  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || `Request gagal (${response.status})`);
  }

  return payload.data;
}

export const api = {
  login: (email, password) =>
    request("/auth/login", {
      method: "POST",
      body: { email, password },
      token: null,
    }),

  me: () => request("/users/me"),

  users: () => request("/users"),
  createUser: (payload) => request("/users", { method: "POST", body: payload }),
  deleteUser: (id) => request(`/users/${id}`, { method: "DELETE" }),

  classes: () => request("/classes"),
  createClass: (name) => request("/classes", { method: "POST", body: { name } }),
  updateClass: (id, name) =>
    request(`/classes/${id}`, { method: "PUT", body: { name } }),
  deleteClass: (id) => request(`/classes/${id}`, { method: "DELETE" }),

  subjects: () => request("/subjects"),
  createSubject: (name) =>
    request("/subjects", { method: "POST", body: { name } }),
  updateSubject: (id, name) =>
    request(`/subjects/${id}`, { method: "PUT", body: { name } }),
  deleteSubject: (id) => request(`/subjects/${id}`, { method: "DELETE" }),

  teachings: () => request("/teachings"),
  createTeaching: (payload) =>
    request("/teachings", { method: "POST", body: payload }),
  updateTeaching: (id, payload) =>
    request(`/teachings/${id}`, { method: "PUT", body: payload }),
  deleteTeaching: (id) =>
    request(`/teachings/${id}`, { method: "DELETE" }),

  materials: (teachingId) =>
    request(`/materials${teachingId ? `?teachingId=${teachingId}` : ""}`),
  createMaterial: (payload) =>
    request("/materials", { method: "POST", body: payload }),

  assignments: (teachingId) =>
    request(`/assignments${teachingId ? `?teachingId=${teachingId}` : ""}`),
  assignment: (id) => request(`/assignments/${id}`),
  createAssignment: (payload) =>
    request("/assignments", { method: "POST", body: payload }),

  questions: (assignmentId) =>
    request(`/assignments/${assignmentId}/questions`),
  createQuestion: (assignmentId, payload) =>
    request(`/assignments/${assignmentId}/questions`, {
      method: "POST",
      body: payload,
    }),
  deleteQuestion: (assignmentId, questionId) =>
    request(`/assignments/${assignmentId}/questions/${questionId}`, {
      method: "DELETE",
    }),
  updateAssignment: (id, payload) =>
    request(`/assignments/${id}`, { method: "PUT", body: payload }),
  deleteAssignment: (id) =>
    request(`/assignments/${id}`, { method: "DELETE" }),

  students: (classId) =>
    request(`/students${classId ? `?classId=${classId}` : ""}`),

  myAttendance: () => request("/attendances/mine"),
  mySubmissions: () => request("/submissions/mine"),

  attendances: (teachingId, date, month) =>
    request(
      `/attendances?${buildQuery({ teachingId, date, month })}`,
    ),
  saveAttendances: (payload) =>
    request("/attendances", { method: "PUT", body: payload }),

  reportsGrades: (params) =>
    request(`/reports/grades?${buildQuery(params)}`),
  reportsAttendance: (params) =>
    request(`/reports/attendance?${buildQuery(params)}`),
  reportsJournals: (params) =>
    request(`/reports/journals?${buildQuery(params)}`),

  dailyAttendances: (classId, date, month) =>
    request(
      `/daily-attendances?${buildQuery({ classId, date, month })}`,
    ),
  saveDailyAttendances: (payload) =>
    request("/daily-attendances", { method: "PUT", body: payload }),

  violations: (params) =>
    request(`/violations${params ? `?${buildQuery(params)}` : ""}`),
  createViolation: (payload) =>
    request("/violations", { method: "POST", body: payload }),
  updateViolation: (id, payload) =>
    request(`/violations/${id}`, { method: "PUT", body: payload }),
  deleteViolation: (id) =>
    request(`/violations/${id}`, { method: "DELETE" }),

  monitoringAttendance: (params) =>
    request(`/monitoring/attendance?${buildQuery(params)}`),
  monitoringStudents: (params) =>
    request(`/monitoring/students?${buildQuery(params)}`),
  monitoringKbm: (params) =>
    request(`/monitoring/kbm?${buildQuery(params)}`),
  monitoringMaterials: (params) =>
    request(`/monitoring/materials?${buildQuery(params)}`),
  monitoringInventory: () => request("/monitoring/inventory"),
  monitoringOverview: () => request("/monitoring/overview"),

  inventoryItems: (params) =>
    request(`/inventory-items?${buildQuery(params || {})}`),
  createInventoryItem: (payload) =>
    request("/inventory-items", { method: "POST", body: payload }),
  updateInventoryItem: (id, payload) =>
    request(`/inventory-items/${id}`, { method: "PUT", body: payload }),
  deleteInventoryItem: (id) =>
    request(`/inventory-items/${id}`, { method: "DELETE" }),

  procurementRequests: (params) =>
    request(`/procurement-requests?${buildQuery(params || {})}`),
  createProcurement: (payload) =>
    request("/procurement-requests", { method: "POST", body: payload }),
  updateProcurement: (id, payload) =>
    request(`/procurement-requests/${id}`, { method: "PUT", body: payload }),

  approvals: (params) =>
    request(`/approvals?${buildQuery(params || {})}`),
  createApproval: (payload) =>
    request("/approvals", { method: "POST", body: payload }),
  decideApproval: (id, payload) =>
    request(`/approvals/${id}/decide`, { method: "PATCH", body: payload }),

  notifications: () => request("/notifications"),
  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllNotificationsRead: () =>
    request("/notifications/read-all", { method: "PATCH" }),

  auditLogs: (params) =>
    request(`/audit-logs?${buildQuery(params || {})}`),

  schedules: (params) =>
    request(`/schedules?${buildQuery(params || {})}`),
  createSchedule: (payload) =>
    request("/schedules", { method: "POST", body: payload }),
  updateSchedule: (id, payload) =>
    request(`/schedules/${id}`, { method: "PUT", body: payload }),
  deleteSchedule: (id) =>
    request(`/schedules/${id}`, { method: "DELETE" }),

  teachingDocuments: (params) =>
    request(`/teaching-documents?${buildQuery(params || {})}`),
  createTeachingDocument: (payload) =>
    request("/teaching-documents", { method: "POST", body: payload }),
  updateTeachingDocument: (id, payload) =>
    request(`/teaching-documents/${id}`, { method: "PUT", body: payload }),
  deleteTeachingDocument: (id) =>
    request(`/teaching-documents/${id}`, { method: "DELETE" }),

  staffAssignments: () => request("/staff-assignments"),
  createStaffAssignment: (payload) =>
    request("/staff-assignments", { method: "POST", body: payload }),
  updateStaffAssignment: (id, payload) =>
    request(`/staff-assignments/${id}`, { method: "PUT", body: payload }),
  deleteStaffAssignment: (id) =>
    request(`/staff-assignments/${id}`, { method: "DELETE" }),

  supervisions: () => request("/supervisions"),
  createSupervision: (payload) =>
    request("/supervisions", { method: "POST", body: payload }),
  updateSupervision: (id, payload) =>
    request(`/supervisions/${id}`, { method: "PUT", body: payload }),
  deleteSupervision: (id) =>
    request(`/supervisions/${id}`, { method: "DELETE" }),

  periods: () => request("/periods"),
  createPeriod: (payload) =>
    request("/periods", { method: "POST", body: payload }),
  updatePeriod: (id, payload) =>
    request(`/periods/${id}`, { method: "PUT", body: payload }),
  deletePeriod: (id) => request(`/periods/${id}`, { method: "DELETE" }),

  journals: (teachingId) => request(`/journals?teachingId=${teachingId}`),
  createJournal: (payload) =>
    request("/journals", { method: "POST", body: payload }),
  deleteJournal: (id) => request(`/journals/${id}`, { method: "DELETE" }),

  submissions: (assignmentId) =>
    request(`/submissions/assignment/${assignmentId}`),
  createSubmission: (payload) =>
    request("/submissions", { method: "POST", body: payload }),
  scoreSubmission: (id, score, feedback) =>
    request(`/submissions/${id}/score`, {
      method: "PATCH",
      body: { score, feedback },
    }),
  gradeAnswer: (submissionId, answerId, finalScore) =>
    request(`/submissions/${submissionId}/answers/${answerId}`, {
      method: "PATCH",
      body: { finalScore },
    }),
};

export function roleLabel(role) {
  return (
    {
      admin: "Administrator",
      teacher: "Guru",
      student: "Siswa",
      kepala_sekolah: "Kepala Sekolah",
    }[role] || role
  );
}

export const POSITION_LABELS = {
  guru: "Guru Mapel",
  wali_kelas: "Wali Kelas",
  bp_bk: "Wakasek BP/BK",
  kesiswaan: "Wakasek Kesiswaan",
  sarpras: "Wakasek Sarpras",
  kurikulum: "Wakasek Kurikulum",
  kepala_program: "Kepala Program",
  kepala_sekolah: "Kepala Sekolah",
};

export function positionLabel(position) {
  return POSITION_LABELS[position] || position;
}

export function formatDate(value) {
  if (!value) return "-";

  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
