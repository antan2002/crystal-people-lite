import React, { useEffect, useMemo, useState } from "react";
import { getGrowthSummary } from "../api";
import { computeOverall, formatMonthLabel } from "../data";
import { Icon } from "./Icon";

function ScoreLineChart({ reviews }) {
  const chronological = useMemo(
    () => [...reviews].sort((a, b) => a.month.localeCompare(b.month)),
    [reviews]
  );

  if (chronological.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
        Score trend will appear once your first monthly check-in is recorded.
      </div>
    );
  }

  const width = 560;
  const height = 180;
  const padX = 44;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const getX = (idx) => {
    if (chronological.length === 1) return padX + plotW / 2;
    return padX + (idx / (chronological.length - 1)) * plotW;
  };

  const getY = (score) => {
    const clamped = Math.max(1, Math.min(5, score));
    return padY + ((5 - clamped) / 4) * plotH;
  };

  const points = chronological
    .map((r, i) => `${getX(i)},${getY(computeOverall(r))}`)
    .join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 min-w-[340px]"
        role="img"
        aria-label="Monthly performance score line chart"
      >
        {[1, 2, 3, 4, 5].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={tick === 3 ? "4 4" : undefined}
              />
              <text
                x={padX - 12}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {chronological.length > 1 && (
          <polyline
            fill="none"
            stroke="#0284c7"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        )}

        {chronological.map((r, i) => {
          const overall = computeOverall(r);
          const cx = getX(i);
          const cy = getY(overall);
          return (
            <g key={r.id}>
              <circle
                cx={cx}
                cy={cy}
                r="6"
                fill="#ffffff"
                stroke="#0284c7"
                strokeWidth="3"
              />
              <text
                x={cx}
                y={cy - 12}
                textAnchor="middle"
                className="fill-slate-900 text-[11px] font-semibold"
              >
                {overall.toFixed(2)}
              </text>
              <text
                x={cx}
                y={height - 4}
                textAnchor="middle"
                className="fill-slate-500 text-[11px]"
              >
                {r.month}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function DimensionPill({ label, score }) {
  const pct = (score / 5) * 100;
  const barColor =
    score >= 4 ? "bg-emerald-500" : score === 3 ? "bg-sky-500" : "bg-amber-500";
  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-bold text-slate-900">{score}/5</span>
      </div>
      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function EmployeeDashboard({ user, reviews, acks = {}, onAcknowledge }) {
  const myReviews = useMemo(
    () =>
      reviews
        .filter((r) => r.employee_id === user.id)
        .sort((a, b) => b.month.localeCompare(a.month)),
    [reviews, user.id]
  );

  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState(null);
  const [sortOrder, setSortOrder] = useState("desc");

  const sortedTimeline = useMemo(() => {
    const copy = [...myReviews];
    copy.sort((a, b) =>
      sortOrder === "desc"
        ? b.month.localeCompare(a.month)
        : a.month.localeCompare(b.month)
    );
    return copy;
  }, [myReviews, sortOrder]);

  const fetchSummary = async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const lastSix = [...myReviews]
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-6);
      const data = await getGrowthSummary({
        employee_name: user.name,
        employee_role: user.title,
        reviews: lastSix,
      });
      setSummaryData(data);
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : "Could not load Growth Summary."
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  // AI summary is manual only (no auto-call on load/review changes).

  const latest = myReviews[0] || null;
  const avgOverall =
    myReviews.length > 0
      ? (
          myReviews.reduce((s, r) => s + computeOverall(r), 0) / myReviews.length
        ).toFixed(2)
      : "N/A";
  const avgOutput =
    myReviews.length > 0
      ? (
          myReviews.reduce((s, r) => s + r.output_quality, 0) / myReviews.length
        ).toFixed(1)
      : "N/A";
  const avgAttendance =
    myReviews.length > 0
      ? (
          myReviews.reduce((s, r) => s + r.attendance, 0) / myReviews.length
        ).toFixed(1)
      : "N/A";
  const avgTeamwork =
    myReviews.length > 0
      ? (
          myReviews.reduce((s, r) => s + r.teamwork, 0) / myReviews.length
        ).toFixed(1)
      : "N/A";

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            My Performance Timeline
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {user.title} · {user.email}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200/90 text-xs font-semibold text-slate-700 self-start shadow-xs">
          <Icon name="calendar_month" className="text-[17px] text-sky-600" />
          <span>{myReviews.length} Monthly Review(s)</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Latest Overall</span>
            <Icon name="workspace_premium" className="text-[18px] text-sky-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-display">
            {latest ? computeOverall(latest).toFixed(2) : "N/A"}
            {latest && (
              <span className="text-sm font-normal text-slate-400"> / 5.0</span>
            )}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Avg across all: {avgOverall}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Output Quality Avg</span>
            <Icon name="trending_up" className="text-[18px] text-emerald-500" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-display">
            {avgOutput}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Cold-chain execution</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Attendance Avg</span>
            <Icon name="schedule" className="text-[18px] text-sky-500" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-display">
            {avgAttendance}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Shift reliability</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Teamwork Avg</span>
            <Icon name="diversity_3" className="text-[18px] text-violet-500" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-display">
            {avgTeamwork}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Cross-hub collaboration</p>
        </div>
      </div>

      {/* Line Chart + AI Growth Summary (POST /api/summary) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <h2 className="text-sm font-bold text-slate-900 mb-3">
            Scores Over Time
          </h2>
          <ScoreLineChart reviews={myReviews} />
        </div>

        <div className="lg:col-span-6 bg-gradient-to-br from-slate-900 to-sky-950 text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <Icon name="auto_awesome" className="text-[18px] text-sky-300" />
                <h2 className="text-sm font-semibold">
                  AI Growth Summary (Last 6 Reviews)
                </h2>
              </div>
              <button
                type="button"
                onClick={fetchSummary}
                disabled={summaryLoading}
                className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-white cursor-pointer disabled:opacity-50"
              >
                <Icon
                  name={summaryLoading ? "progress_activity" : "refresh"}
                  className={`text-[15px] ${summaryLoading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>

            {summaryLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-300">
                <Icon name="progress_activity" className="text-[18px] animate-spin" />
                Summarizing your last 6 reviews...
              </div>
            ) : summaryError ? (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
                {summaryError}
              </div>
            ) : summaryData ? (
              <div className="space-y-3 text-xs">
                <p className="text-sm font-medium text-sky-200 leading-relaxed">
                  {summaryData.summary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold mb-1.5">
                      Improving Areas
                    </p>
                    {summaryData.improving_areas?.length > 0 ? (
                      <ul className="space-y-1 text-slate-200">
                        {summaryData.improving_areas.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-emerald-400">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-slate-400">None flagged yet.</p>
                    )}
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold mb-1.5">
                      Declining Areas
                    </p>
                    {summaryData.declining_areas?.length > 0 ? (
                      <ul className="space-y-1 text-slate-200">
                        {summaryData.declining_areas.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-amber-400">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-slate-300">No declining trends.</p>
                    )}
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold mb-1.5">
                    2 Goals for Next Month
                  </p>
                  <ul className="space-y-1 text-slate-200">
                    {summaryData.goals?.map((goal, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-sky-400 font-bold">{i + 1}.</span>
                        <span>{goal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-xs text-slate-300 mb-3">Generate a personalized growth summary when you're ready.</p>
                <button type="button" onClick={fetchSummary} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer">
                  <Icon name="auto_awesome" className="text-[15px] text-sky-300" />
                  Generate Summary
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Vertical Timeline */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-base font-bold text-slate-900">
            Monthly Feedback Timeline
          </h2>
          {myReviews.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <Icon name="swap_vert" className="text-[16px] text-sky-600" />
              {sortOrder === "desc" ? "Newest First" : "Oldest First"}
            </button>
          )}
        </div>

        {sortedTimeline.length === 0 ? (
          <div className="py-12 text-center">
            <Icon name="chat_bubble_outline" className="text-[32px] text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-700">
              No monthly reviews recorded yet for {user.name}.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Sign in as Manager to submit a review and see it appear here immediately.
            </p>
          </div>
        ) : (
          <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
            {sortedTimeline.map((rev) => {
              const overall = computeOverall(rev);
              const formattedDate = new Date(rev.created_at).toLocaleDateString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }
              );

              return (
                <div key={rev.id} className="relative">
                  <span className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full bg-sky-600 ring-4 ring-white" />

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 hover:border-sky-200 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {formatMonthLabel(rev.month)}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Submitted {formattedDate}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          overall >= 4.2
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : overall >= 3.2
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {overall.toFixed(2)} / 5.0
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
                      <DimensionPill label="Output Quality" score={rev.output_quality} />
                      <DimensionPill label="Attendance" score={rev.attendance} />
                      <DimensionPill label="Teamwork" score={rev.teamwork} />
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Manager Comment
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {rev.comment}
                      </p>
                      <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                        <span className="text-[11px] text-slate-500">
                          {acks[rev.id] ? "Acknowledged " + new Date(acks[rev.id]).toLocaleDateString() : "Not yet acknowledged"}
                        </span>
                        <button type="button" disabled={Boolean(acks[rev.id])} onClick={function () { onAcknowledge && onAcknowledge(rev.id); }} className={"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer " + (acks[rev.id] ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-sky-600 text-white hover:bg-sky-700")}>
                          <Icon name="done_all" className="text-[15px]" />
                          {acks[rev.id] ? "Read" : "Acknowledge"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
