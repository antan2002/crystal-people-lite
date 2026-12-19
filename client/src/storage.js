// Lightweight localStorage helpers for prototype-only states.
// These survive page refresh before the optional Supabase RLS migration is applied.
const ACK_KEY = "crystal.acks.v1";
const GOAL_KEY = "crystal.goals.v1";

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function getAcknowledgedMap() {
  return read(ACK_KEY);
}

export function acknowledgeReview(reviewId) {
  const map = read(ACK_KEY);
  map[reviewId] = new Date().toISOString();
  write(ACK_KEY, map);
  return map;
}

export function getGoalMap() {
  return read(GOAL_KEY);
}

export function toggleGoal(employeeId, month, goalKey) {
  const map = read(GOAL_KEY);
  const key = `${employeeId}|${month}|${goalKey}`;
  map[key] = !map[key];
  write(GOAL_KEY, map);
  return map;
}
