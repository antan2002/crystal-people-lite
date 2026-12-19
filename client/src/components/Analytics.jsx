import React, { useMemo } from "react";
import { computeOverall } from "../data";

const COLORS = {
  1: "bg-rose-500",
  2: "bg-orange-500",
  3: "bg-amber-400",
  4: "bg-sky-500",
  5: "bg-emerald-500",
};

function colorFor(score) {
  return COLORS[Math.max(1, Math.min(5, Math.round(score)))] || "bg-slate-300";
}

export function DimensionChart({ reviews }) {
  const rows = useMemo(() => {
    const keys = [
      ["output_quality", "Output Quality", "from-sky-500 to-cyan-400"],
      ["attendance", "Attendance", "from-violet-500 to-purple-400"],
      ["teamwork", "Teamwork", "from-emerald-500 to-teal-400"],
    ];
    return keys.map(function (entry) {
      const key = entry[0];
      const avg = reviews.length
        ? reviews.reduce(function (sum, r) { return sum + Number(r[key] || 0); }, 0) / reviews.length
        : 0;
      return { key: key, label: entry[1], gradient: entry[2], avg: avg };
    });
  }, [reviews]);

  return (
    <div className="space-y-4">
      {rows.map(function (row) {
        const width = (row.avg / 5) * 100 + "%";
        const cls = "h-full rounded-full bg-gradient-to-r " + row.gradient;
        return (
          <div key={row.key}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-600">{row.label}</span>
              <span className="font-bold text-slate-900">{row.avg.toFixed(2)} / 5</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div className={cls} style={{ width: width }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MonthlyTrendChart({ reviews, months }) {
  const data = useMemo(function () {
    return months.map(function (month) {
      const list = reviews.filter(function (r) { return r.month === month; });
      const avg = list.length
        ? list.reduce(function (s, r) { return s + computeOverall(r); }, 0) / list.length
        : 0;
      return { month: month, avg: avg, count: list.length };
    });
  }, [reviews, months]);

  const w = 560;
  const h = 170;
  const pad = 36;
  const plotW = w - pad * 2;
  const plotH = h - pad * 2;
  const getX = function (i) { return data.length < 2 ? pad + plotW / 2 : pad + (i / (data.length - 1)) * plotW; };
  const getY = function (v) { return pad + ((5 - Math.max(1, Math.min(5, v))) / 4) * plotH; };
  const points = data.map(function (d, i) { return getX(i) + "," + getY(d.avg); }).join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={"0 0 " + w + " " + h} className="w-full h-44 min-w-[340px]" role="img" aria-label="Monthly team average trend">
        {[1,2,3,4,5].map(function (tick) {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line x1={pad} y1={y} x2={w - pad} y2={y} stroke="#e2e8f0" />
              <text x={pad - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px]">{tick}</text>
            </g>
          );
        })}
        {data.length > 1 && <polyline fill="none" stroke="#0284c7" strokeWidth="3" points={points} />}
        {data.map(function (d, i) {
          return (
            <g key={d.month}>
              <circle cx={getX(i)} cy={getY(d.avg)} r="4" fill="#fff" stroke="#0284c7" strokeWidth="2.5" />
              <text x={getX(i)} y={h - 4} textAnchor="middle" className="fill-slate-500 text-[10px]">{d.month.slice(5)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function Heatmap({ employees, reviews, months }) {
  const byEmpMonth = useMemo(function () {
    const map = {};
    reviews.forEach(function (r) { map[r.employee_id + "|" + r.month] = r; });
    return map;
  }, [reviews]);

  return (
    <div className="overflow-x-auto -mx-2 px-2">
      <table className="text-[10px] border-separate border-spacing-1">
        <thead>
          <tr>
            <th className="text-left text-slate-500 font-medium pr-2 sticky left-0 bg-white">Employee</th>
            {months.map(function (m) { return <th key={m} className="text-slate-500 font-medium px-0.5">{m.slice(5)}</th>; })}
          </tr>
        </thead>
        <tbody>
          {employees.map(function (emp) {
            return (
              <tr key={emp.id}>
                <td className="text-slate-700 font-medium pr-2 sticky left-0 bg-white whitespace-nowrap">{emp.name.split(" ")[0]} {emp.name.split(" ")[1] ? emp.name.split(" ")[1][0] + "." : ""}</td>
                {months.map(function (m) {
                  const r = byEmpMonth[emp.id + "|" + m];
                  const score = r ? computeOverall(r) : null;
                  const cls = score === null ? "bg-slate-100" : colorFor(score);
                  const title = r ? emp.name + " " + m + ": " + score + "/5" : emp.name + " " + m + ": no review";
                  return <td key={m} title={title} className={"w-7 h-7 rounded text-center align-middle font-semibold text-white " + cls}>{score === null ? "-" : score.toFixed(1)}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500">
        <span>Low</span>
        <span className="w-4 h-3 rounded bg-rose-500" />
        <span className="w-4 h-3 rounded bg-orange-500" />
        <span className="w-4 h-3 rounded bg-amber-400" />
        <span className="w-4 h-3 rounded bg-sky-500" />
        <span className="w-4 h-3 rounded bg-emerald-500" />
        <span>High</span>
      </div>
    </div>
  );
}

export function AttentionAlerts({ employees, reviews, months }) {
  const alerts = useMemo(function () {
    const byId = {};
    employees.forEach(function (e) { byId[e.id] = e; });
    return months.slice(1).map(function (month, idx) {
      const prev = months[idx];
      const curr = month;
      const flagged = [];
      reviews.forEach(function (r) {
        if (r.month !== curr) return;
        const prior = reviews.find(function (p) { return p.employee_id === r.employee_id && p.month === prev; });
        if (!prior) return;
        const drop = computeOverall(prior) - computeOverall(r);
        if (drop >= 1) {
          flagged.push({ employee: byId[r.employee_id], month: curr, drop: drop, from: computeOverall(prior), to: computeOverall(r) });
        }
      });
      return { month: curr, flagged: flagged };
    }).filter(function (g) { return g.flagged.length > 0; });
  }, [employees, reviews, months]);

  if (!alerts.length) {
    return <p className="text-xs text-slate-500">No attention flags in the selected window.</p>;
  }

  return (
    <div className="space-y-3">
      {alerts.map(function (g) {
        return (
          <div key={g.month} className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <p className="text-xs font-bold text-amber-900 mb-2">{g.month} compared with previous month</p>
            {g.flagged.map(function (f) {
              return (
                <div key={f.employee.id} className="flex items-center justify-between gap-2 py-1 text-xs">
                  <span className="font-medium text-slate-800">{f.employee.name}</span>
                  <span className="text-amber-800">{f.from.toFixed(1)} to {f.to.toFixed(1)} (-{f.drop.toFixed(1)})</span>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function BiasCheck({ reviews }) {
  const info = useMemo(function () {
    const byEmp = {};
    reviews.forEach(function (r) {
      if (!byEmp[r.employee_id]) byEmp[r.employee_id] = [];
      byEmp[r.employee_id].push(computeOverall(r));
    });
    const values = Object.values(byEmp).map(function (arr) {
      return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
    });
    const min = values.length ? Math.min.apply(null, values) : 0;
    const max = values.length ? Math.max.apply(null, values) : 0;
    return { min: min, max: max, spread: max - min, employees: values.length };
  }, [reviews]);

  const flat = info.spread > 0 && info.spread < 0.4;
  return (
    <div className={"rounded-xl border p-3 text-xs " + (flat ? "border-violet-200 bg-violet-50 text-violet-900" : "border-slate-200 bg-slate-50 text-slate-600")}>
      <p className="font-bold mb-1">Bias check</p>
      {flat
        ? "Warning: averages are nearly identical across employees. Scores may be too uniform to be useful."
        : "Score spread across employees looks healthy (" + info.spread.toFixed(2) + " points)."}
    </div>
  );
}
