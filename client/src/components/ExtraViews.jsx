import React, { useMemo, useState } from "react";
import { createEmployee, getTeamReport } from "../api";
import { computeOverall } from "../data";
import { AttentionAlerts, BiasCheck, DimensionChart, Heatmap, MonthlyTrendChart } from "./Analytics";
import { Icon } from "./Icon";

function Panel({ title, subtitle, children, className }) {
  return (
    <section className={"bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm " + (className || "")}>
      <div className="mb-4">
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export function ManagerAnalytics({ employees, reviews }) {
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState(null);

  async function runReport() {
    setReportLoading(true);
    setReportError(null);
    try {
      const latest = reviews.map(function (r) { return r.month; }).sort().pop() || "";
      const data = await getTeamReport({ month: latest, reviews: reviews, employees: employees });
      setReport(data);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Report failed");
    } finally {
      setReportLoading(false);
    }
  }

  const months = useMemo(function () {
    return Array.from(new Set(reviews.map(function (r) { return r.month; }))).sort();
  }, [reviews]);

  const monthAverages = useMemo(function () {
    return months.map(function (m) {
      const list = reviews.filter(function (r) { return r.month === m; });
      return { month: m, count: list.length, avg: list.length ? list.reduce(function (s, r) { return s + computeOverall(r); }, 0) / list.length : 0 };
    });
  }, [months, reviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Team Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">Dimensions, monthly trend, heatmap, and AI attention signals.</p>
        </div>
        <button type="button" onClick={runReport} disabled={reportLoading} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60">
          <Icon name={reportLoading ? "progress_activity" : "auto_awesome"} className={"text-[17px] " + (reportLoading ? "animate-spin" : "")} />
          {reportLoading ? "Writing report..." : "AI Team Report"}
        </button>
      </div>

      {reportError && <p className="text-xs text-rose-600">{reportError}</p>}
      {report && (
        <section className="rounded-2xl border border-violet-200 bg-violet-50/60 p-5">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="text-sm font-bold text-violet-900">Monthly report - latest cycle</h2>

          </div>
          <p className="text-sm text-slate-800">{report.summary}</p>
          <ul className="mt-2 space-y-1 text-xs text-slate-700">
            {report.recommendations.map(function (r, i) { return <li key={i}>- {r}</li>; })}
          </ul>
          {report.attention && report.attention.length > 0 && (
            <p className="text-xs text-amber-700 mt-2">AI flags: {report.attention.map(function (a) { return a.name + " (" + a.from + " to " + a.current + ")"; }).join(", ")}</p>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Panel title="Average by dimension" subtitle="Across all seeded reviews">
          <DimensionChart reviews={reviews} />
        </Panel>
        <Panel title="Monthly team average" subtitle="Overall score by cycle" className="lg:col-span-2">
          <MonthlyTrendChart reviews={reviews} months={months} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Panel title="Performance heatmap" subtitle="Employee by month, colored by overall score" className="xl:col-span-2">
          <Heatmap employees={employees} reviews={reviews} months={months} />
        </Panel>
        <div className="space-y-5">
          <Panel title="Attention alerts" subtitle="AI-style signal: a decline of 1+ points vs prior month">
            <AttentionAlerts employees={employees} reviews={reviews} months={months} />
          </Panel>
          <Panel title="Bias check" subtitle="Score spread across the team">
            <BiasCheck reviews={reviews} />
          </Panel>
        </div>
      </div>

      <Panel title="Cycle coverage" subtitle="Reviews recorded per month">
        <div className="flex flex-wrap gap-3">
          {monthAverages.map(function (m) {
            return (
              <div key={m.month} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">{m.month}</p>
                <p className="text-sm font-bold text-slate-900">{m.count} reviews - {m.avg ? m.avg.toFixed(2) : "-"}</p>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

// PLACEHOLDER
