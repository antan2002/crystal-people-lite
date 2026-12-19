export function employeeToSessionUser(emp) {
  return {
    id: emp.id,
    name: emp.name,
    email: emp.email,
    userRole: "employee",
    title: emp.role,
  };
}

export function computeOverall(review) {
  return Number(
    ((review.output_quality + review.attendance + review.teamwork) / 3).toFixed(2)
  );
}

export function formatMonthLabel(ym) {
  const [yearStr, monthStr] = String(ym || "").split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return ym;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
