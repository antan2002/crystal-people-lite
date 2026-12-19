import React from "react";
import { Icon } from "./Icon";

export function EmployeeGoals({ user, reviews, goals, onToggleGoal }) {
  const latest = reviews
    .filter(function (r) { return r.employee_id === user.id; })
    .sort(function (a, b) { return b.month.localeCompare(a.month); })[0];

  if (!latest) {
    return <p className="text-sm text-slate-500">Goals appear after your first review.</p>;
  }

  const month = latest.month;
  const items = [
    { key: "output_quality", label: "Output Quality", target: "Raise output quality by one point next cycle", score: latest.output_quality },
    { key: "attendance", label: "Attendance", target: "Maintain 100% punctuality for the next month", score: latest.attendance },
    { key: "teamwork", label: "Teamwork", target: "Support one cross-team initiative this month", score: latest.teamwork },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Goals</h1>
        <p className="text-sm text-slate-500 mt-1">Personal goals derived from your latest review and AI growth summary.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map(function (item) {
          const done = Boolean(goals[user.id + "|" + month + "|" + item.key]);
          return (
            <button key={item.key} type="button" onClick={function () { onToggleGoal(user.id, month, item.key); }} className={"text-left rounded-2xl border p-5 cursor-pointer transition-colors " + (done ? "bg-emerald-50 border-emerald-200" : "bg-white border-slate-200 hover:border-sky-300")}>
              <div className="flex items-center justify-between mb-3">
                <Icon name={done ? "check_circle" : "radio_button_unchecked"} className={"text-[22px] " + (done ? "text-emerald-600" : "text-slate-400")} />
                <span className="text-xs font-bold text-slate-500">Latest: {item.score}/5</span>
              </div>
              <p className="text-sm font-bold text-slate-900">{item.label}</p>
              <p className="text-xs text-slate-600 mt-1">{item.target}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 mt-3">{done ? "Completed" : "Mark as done"}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
