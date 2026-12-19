import React, { useMemo, useState } from "react";
import { coachComment } from "../api";
import { computeOverall, formatMonthLabel } from "../data";
import { Icon } from "./Icon";
import { MonthPicker } from "./MonthPicker";

const SCORE_LABELS = {
  1: "Needs Urgent Focus",
  2: "Below Expectations",
  3: "Meets Expectations",
  4: "Exceeds Expectations",
  5: "Exceptional",
};

function ScoreSelector({ label, description, value, onChange, disabled }) {
  return (
    <div className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 shrink-0">
          {value}/5 · {SCORE_LABELS[value]}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((num) => {
          const active = value === num;
          return (
            <button
              key={num}
              type="button"
              disabled={disabled}
              onClick={() => onChange(num)}
              className={`py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                active
                  ? num >= 4
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                    : num === 3
                    ? "bg-sky-600 text-white border-sky-600 shadow-xs"
                    : "bg-amber-500 text-white border-amber-500 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100"
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ManagerDashboard({ employees, reviews, onCreateReview, acks = {}, notify }) {
  const [selectedMonth, setSelectedMonth] = useState(function () {
    var latest = reviews.map(function (r) { return r.month; }).sort().pop();
    return latest || new Date().toISOString().slice(0, 7);
  });
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Review form state
  const [outputQuality, setOutputQuality] = useState(4);
  const [attendance, setAttendance] = useState(4);
  const [teamwork, setTeamwork] = useState(4);
  const [comment, setComment] = useState("");

  // Comment Coach AI state (non-blocking if AI fails)
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachResult, setCoachResult] = useState(null);
  const [coachError, setCoachError] = useState(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const selectedEmployee =
    employees.find((e) => e.id === selectedEmpId) || employees[0];

  const activeMonths = useMemo(
    () => Array.from(new Set(reviews.map((r) => r.month))),
    [reviews]
  );

  const monthReviews = useMemo(
    () => reviews.filter((r) => r.month === selectedMonth),
    [reviews, selectedMonth]
  );

  const reviewedMap = useMemo(() => {
    const map = new Map();
    for (const r of monthReviews) {
      map.set(r.employee_id, r);
    }
    return map;
  }, [monthReviews]);

  // Duplicate-review protection check for selected employee + month
  const existingForSelection = reviewedMap.get(selectedEmpId) || null;

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        emp.name.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      const isReviewed = reviewedMap.has(emp.id);
      if (statusFilter === "pending") return !isReviewed;
      if (statusFilter === "reviewed") return isReviewed;
      return true;
    });
  }, [employees, searchQuery, statusFilter, reviewedMap]);

  const empHistory = useMemo(
    () =>
      reviews
        .filter((r) => r.employee_id === selectedEmpId)
        .sort((a, b) => b.month.localeCompare(a.month)),
    [reviews, selectedEmpId]
  );

  const avgMonthScore =
    monthReviews.length > 0
      ? (
          monthReviews.reduce((sum, r) => sum + computeOverall(r), 0) /
          monthReviews.length
        ).toFixed(2)
      : "N/A";

  const liveOverall = ((outputQuality + attendance + teamwork) / 3).toFixed(2);

  function exportCsv() {
    var header = ["employee_id", "month", "output_quality", "attendance", "teamwork", "comment", "created_at"];
    var lines = reviews.map(function (r) {
      return header.map(function (k) {
        var v = String(r[k] == null ? "" : r[k]);
        return '"' + v.replace(/"/g, '""') + '"';
      }).join(",");
    });
    var blob = new Blob([header.join(",") + "\n" + lines.join("\n")], { type: "text/csv" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "crystal-reviews.csv";
    a.click();
    URL.revokeObjectURL(url);
    if (notify) notify("Exported " + reviews.length + " reviews to CSV.");
  }

  const resetFormState = () => {
    setOutputQuality(4);
    setAttendance(4);
    setTeamwork(4);
    setComment("");
    setCoachResult(null);
    setCoachError(null);
    setSubmitSuccess(null);
    setSubmitError(null);
  };

  const handleSelectEmployee = (empId) => {
    setSelectedEmpId(empId);
    resetFormState();
  };

  const handleMonthChange = (nextMonth) => {
    setSelectedMonth(nextMonth);
    resetFormState();
  };

  // AI Feature A: Comment Coach (POST /api/coach)
  const handleRunCoach = async () => {
    if (!selectedEmployee) return;
    setCoachError(null);
    setCoachLoading(true);
    try {
      const data = await coachComment({
        employee_name: selectedEmployee.name,
        employee_role: selectedEmployee.role,
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment,
      });
      setCoachResult(data);
    } catch (err) {
      // Non-blocking: manager can still submit review even if AI fails
      setCoachError(
        err instanceof Error
          ? `${err.message}. You can still submit your review below.`
          : "Comment Coach unavailable. You can still submit your review below."
      );
    } finally {
      setCoachLoading(false);
    }
  };

  // Submit review (POST /api/reviews) with duplicate-review protection
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmployee || existingForSelection) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    if (!comment.trim()) {
      setSubmitError("Please write a comment before submitting the review.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onCreateReview({
        employee_id: selectedEmployee.id,
        month: selectedMonth,
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment: comment.trim(),
      });
      setSubmitSuccess(
        `Submitted ${formatMonthLabel(selectedMonth)} review for ${selectedEmployee.name} (${computeOverall(
          res.review
        ).toFixed(2)}/5).`
      );
      setComment("");
      setCoachResult(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header + Calendar Month Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Manager Check-In Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Score your {employees.length}-person team monthly and review individual feedback history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
            <Icon name="download" className="text-[16px] text-sky-600" />
            Export CSV
          </button>
          <MonthPicker
            value={selectedMonth}
            onChange={handleMonthChange}
            activeMonths={activeMonths}
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-sky-300 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Team Roster</span>
            <Icon name="groups" className="text-[18px] text-slate-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-display">
            {employees.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Show all employees</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("pending")}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-sky-300 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Reviewed This Month</span>
            <Icon name="check_circle" className="text-[18px] text-emerald-500" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-display">
            {monthReviews.length}
            <span className="text-sm font-normal text-slate-400"> / {employees.length}</span>
          </p>
          <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-600 rounded-full transition-all"
              style={{
                width: `${
                  employees.length ? (monthReviews.length / employees.length) * 100 : 0
                }%`,
              }}
            />
          </div>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Cycle Avg Score</span>
            <Icon name="trending_up" className="text-[18px] text-sky-500" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-display">
            {avgMonthScore}
            {avgMonthScore !== "N/A" && (
              <span className="text-sm font-normal text-slate-400"> / 5.0</span>
            )}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{formatMonthLabel(selectedMonth)}</p>
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 20 Employees with "Reviewed this month" status */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="p-4 border-b border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Employees ({filteredEmployees.length})
              </h2>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl text-xs">
                {["all", "pending", "reviewed"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2.5 py-1 rounded-lg capitalize font-medium transition-colors cursor-pointer ${
                      statusFilter === tab
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Icon
                name="search"
                className="text-[18px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, role, email..."
                className="w-full pl-9 pr-9 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <Icon name="close" className="text-[16px]" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[640px] overflow-y-auto divide-y divide-slate-100">
            {filteredEmployees.map((emp) => {
              const rev = reviewedMap.get(emp.id);
              const isSelected = emp.id === selectedEmpId;
              const initials = emp.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2);

              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => handleSelectEmployee(emp.id)}
                  className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-sky-50/80 border-l-4 border-l-sky-600"
                      : "hover:bg-slate-50 border-l-4 border-l-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isSelected
                          ? "bg-sky-600 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {emp.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {emp.role}
                      </p>
                    </div>
                  </div>

                  {rev ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      <Icon name="check_circle" className="text-[14px]" />
                      Reviewed ({computeOverall(rev).toFixed(1)})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 shrink-0">
                      <Icon name="schedule" className="text-[14px]" />
                      Pending
                    </span>
                  )}
                </button>
              );
            })}
            {filteredEmployees.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                No employees match your filter.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Review Form + Duplicate Protection + Review History */}
        {selectedEmployee && (
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-200/80">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedEmployee.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedEmployee.role} · {selectedEmployee.email} ·{" "}
                    {formatMonthLabel(selectedMonth)}
                  </p>
                </div>

                {!existingForSelection && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white self-start sm:self-auto">
                    <span className="text-xs text-slate-300">Overall</span>
                    <span className="text-base font-bold text-sky-400">
                      {liveOverall}
                    </span>
                    <span className="text-xs text-slate-400">/ 5</span>
                  </div>
                )}
              </div>

              {/* Duplicate-Review Protection Banner */}
              {existingForSelection ? (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <Icon name="verified" className="text-[20px] text-emerald-600" />
                      <span className="text-sm font-bold">
                        Already Reviewed for {formatMonthLabel(selectedMonth)}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white border border-emerald-200 text-emerald-700">
                      {computeOverall(existingForSelection).toFixed(2)} / 5.0
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800/90">
                    Duplicate-review protection is active: only one review per employee per month is permitted. Select another month from the calendar or choose a pending employee.
                  </p>
                  <div className="bg-white rounded-xl border border-emerald-200/80 p-3.5 text-xs space-y-2">
                    <div className="flex flex-wrap gap-3 font-semibold text-slate-700">
                      <span>Output Quality: {existingForSelection.output_quality}/5</span>
                      <span>Attendance: {existingForSelection.attendance}/5</span>
                      <span>Teamwork: {existingForSelection.teamwork}/5</span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {existingForSelection.comment}
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <ScoreSelector
                    label="Output Quality"
                    description="Accuracy, cold-chain compliance, SLA execution, and zero spoilage"
                    value={outputQuality}
                    onChange={setOutputQuality}
                    disabled={submitting}
                  />
                  <ScoreSelector
                    label="Attendance"
                    description="Shift punctuality, handover readiness, and reliability"
                    value={attendance}
                    onChange={setAttendance}
                    disabled={submitting}
                  />
                  <ScoreSelector
                    label="Teamwork"
                    description="Cross-hub communication, safety support, and floor collaboration"
                    value={teamwork}
                    onChange={setTeamwork}
                    disabled={submitting}
                  />

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label
                        htmlFor="review-comment"
                        className="text-sm font-semibold text-slate-900"
                      >
                        Written Comment
                      </label>
                      <button
                        type="button"
                        onClick={handleRunCoach}
                        disabled={coachLoading || submitting}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Icon
                          name={coachLoading ? "progress_activity" : "auto_awesome"}
                          className={`text-[15px] ${coachLoading ? "animate-spin" : ""}`}
                        />
                        {coachLoading ? "Coaching..." : "Comment Coach"}
                      </button>
                    </div>
                    <textarea
                      id="review-comment"
                      rows={4}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      disabled={submitting}
                      placeholder={`Write monthly feedback for ${selectedEmployee.name}...`}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {/* Non-blocking AI Coach error state */}
                  {coachError && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                      <Icon name="info" className="text-[16px] shrink-0" />
                      <span>{coachError}</span>
                    </div>
                  )}

                  {/* AI Comment Coach Output */}
                  {coachResult && (
                    <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon name="auto_awesome" className="text-[17px] text-violet-600" />
                          <span className="text-xs font-bold uppercase tracking-wider text-violet-900">
                            AI Comment Coach
                          </span>
                        </div>

                      </div>

                      {coachResult.consistency_warning && (
                        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                          <Icon name="warning" className="text-[16px] text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold">Consistency Warning: </span>
                            <span>{coachResult.consistency_warning}</span>
                          </div>
                        </div>
                      )}

                      {Array.isArray(coachResult.issues) && coachResult.issues.length > 0 && (
                        <div className="text-xs text-slate-700">
                          <p className="font-semibold text-violet-900 mb-1">
                            Wording Issues Found:
                          </p>
                          <ul className="space-y-1">
                            {coachResult.issues.map((issue, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-violet-500">•</span>
                                <span>{issue}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="bg-white rounded-xl border border-violet-200/80 p-3.5">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-semibold text-slate-500 uppercase">
                            Improved Comment
                          </span>
                          <button
                            type="button"
                            onClick={() => setComment(coachResult.improved_comment)}
                            className="text-xs font-semibold text-violet-700 hover:text-violet-900 underline cursor-pointer"
                          >
                            Use Improved Comment
                          </button>
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {coachResult.improved_comment}
                        </p>
                      </div>
                    </div>
                  )}

                  {submitError && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                      <Icon name="warning" className="text-[16px] shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {submitSuccess && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                      <Icon name="check_circle" className="text-[16px] shrink-0 text-emerald-600" />
                      <span>{submitSuccess}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-slate-500">
                      Saves to {formatMonthLabel(selectedMonth)}
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Icon
                        name={submitting ? "progress_activity" : "send"}
                        className={`text-[17px] ${submitting ? "animate-spin" : ""}`}
                      />
                      {submitting ? "Submitting..." : "Submit Review"}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Review History per Employee */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Review History for {selectedEmployee.name} ({empHistory.length})
                </h3>
                <span className="text-xs text-slate-400">Chronological</span>
              </div>

              {empHistory.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No previous monthly reviews recorded for {selectedEmployee.name}.
                </p>
              ) : (
                <div className="space-y-3">
                  {empHistory.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleMonthChange(rev.month)}
                          className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
                        >
                          {formatMonthLabel(rev.month)}
                        </button>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-500">
                            O:{rev.output_quality} · A:{rev.attendance} · T:{rev.teamwork}
                          </span>
                          <span className="px-2 py-0.5 rounded-full font-bold bg-white border border-slate-200 text-slate-800">
                            {computeOverall(rev).toFixed(2)}/5
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {rev.comment}
                      </p>
                      <p className={"text-[10px] mt-1.5 font-semibold " + (acks[rev.id] ? "text-emerald-600" : "text-slate-400")}>
                        {acks[rev.id] ? "Read by employee" : "Awaiting employee acknowledgement"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
