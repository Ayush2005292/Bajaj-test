const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Request failed");
  }

  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  listTickets: ({ priority, breached }) => {
    const params = new URLSearchParams();
    if (priority) params.append("priority", priority);
    if (breached) params.append("breached", "true");
    const query = params.toString();
    return request(`/tickets${query ? `?${query}` : ""}`);
  },
  createTicket: (payload) => request("/tickets", { method: "POST", body: JSON.stringify(payload) }),
  moveTicket: (id, status) => request(`/tickets/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  getStats: () => request("/tickets/stats"),
};

export const statuses = ["open", "in_progress", "resolved", "closed"];

export function formatAge(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export function nextStatuses(status) {
  const index = statuses.indexOf(status);
  return [statuses[index - 1], statuses[index + 1]].filter(Boolean);
}
