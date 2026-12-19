const API_BASE = import.meta.env.VITE_API_URL || "https://crystal-people-lite-sz7p.onrender.com";

export async function getEmployees() {
  const res = await fetch(`${API_BASE}/api/employees`);
  if (!res.ok) throw new Error("Failed to load employees");
  return res.json();
}

export async function getReviews(params = {}) {
  const qs = new URLSearchParams();
  if (params.employee_id) qs.set("employee_id", params.employee_id);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/reviews${suffix}`);
  if (!res.ok) throw new Error("Failed to load reviews");
  return res.json();
}

export async function createReview(payload) {
  const res = await fetch(`${API_BASE}/api/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to submit review");
  }
  return data;
}

export async function createEmployee(payload) {
  const res = await fetch(`${API_BASE}/api/employees`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to add employee");
  }
  return data;
}

export async function coachComment(payload) {
  const res = await fetch(`${API_BASE}/api/coach`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Comment Coach request failed");
  }
  return data;
}

export async function getGrowthSummary(payload) {
  const res = await fetch(`${API_BASE}/api/summary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Growth Summary request failed");
  }
  return data;
}

export async function getTeamReport(payload) {
  const res = await fetch(`${API_BASE}/api/team-report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Team report request failed");
  }
  return data;
}
