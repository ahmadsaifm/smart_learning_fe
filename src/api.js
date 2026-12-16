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

  subjects: () => request("/subjects"),
  createSubject: (name) =>
    request("/subjects", { method: "POST", body: { name } }),

  teachings: () => request("/teachings"),
  createTeaching: (payload) =>
    request("/teachings", { method: "POST", body: payload }),

  assignments: (teachingId) =>
    request(`/assignments${teachingId ? `?teachingId=${teachingId}` : ""}`),
  assignment: (id) => request(`/assignments/${id}`),
  createAssignment: (payload) =>
    request("/assignments", { method: "POST", body: payload }),

  submissions: (assignmentId) =>
    request(`/submissions/assignment/${assignmentId}`),
  createSubmission: (payload) =>
    request("/submissions", { method: "POST", body: payload }),
  scoreSubmission: (id, score) =>
    request(`/submissions/${id}/score`, { method: "PATCH", body: { score } }),
};

export function roleLabel(role) {
  return { admin: "Administrator", teacher: "Guru", student: "Siswa" }[role] || role;
}

export function formatDate(value) {
  if (!value) return "-";

  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
