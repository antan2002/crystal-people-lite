import React, { useEffect, useRef, useState } from "react";
import { formatMonthLabel } from "../data";
import { Icon } from "./Icon";

const MONTHS = [
  { num: "01", short: "Jan" },
  { num: "02", short: "Feb" },
  { num: "03", short: "Mar" },
  { num: "04", short: "Apr" },
  { num: "05", short: "May" },
  { num: "06", short: "Jun" },
  { num: "07", short: "Jul" },
  { num: "08", short: "Aug" },
  { num: "09", short: "Sep" },
  { num: "10", short: "Oct" },
  { num: "11", short: "Nov" },
  { num: "12", short: "Dec" },
];

export function MonthPicker({ value, onChange, activeMonths = [] }) {
  const [open, setOpen] = useState(false);
  const initialYear = Number(String(value || "").split("-")[0]) || new Date().getFullYear();
  const [viewYear, setViewYear] = useState(initialYear);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleToggle = () => {
    if (!open) {
      const y = Number(String(value || "").split("-")[0]) || new Date().getFullYear();
      setViewYear(y);
    }
    setOpen((prev) => !prev);
  };

  const handleSelectMonth = (monthNum) => {
    onChange(`${viewYear}-${monthNum}`);
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2.5 bg-white border border-slate-200/90 hover:border-sky-300 rounded-xl px-3.5 py-2 shadow-xs transition-colors cursor-pointer"
      >
        <Icon name="calendar_month" className="text-[18px] text-sky-600" />
        <span className="text-xs font-medium text-slate-500">Cycle:</span>
        <span className="text-sm font-semibold text-slate-900">
          {formatMonthLabel(value)}
        </span>
        <Icon
          name="expand_more"
          className={`text-[18px] text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Select review month"
          className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-lg p-4 z-30"
        >
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              aria-label="Previous year"
              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <Icon name="chevron_left" className="text-[18px]" />
            </button>
            <span className="text-sm font-bold text-slate-900 font-display">
              {viewYear}
            </span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              aria-label="Next year"
              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <Icon name="chevron_right" className="text-[18px]" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((m) => {
              const ym = `${viewYear}-${m.num}`;
              const isSelected = ym === value;
              const hasReviews = activeMonths.includes(ym);
              return (
                <button
                  key={m.num}
                  type="button"
                  onClick={() => handleSelectMonth(m.num)}
                  className={`relative py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 text-white"
                      : "bg-slate-50 text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                  }`}
                >
                  {m.short}
                  {hasReviews && (
                    <span
                      className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                        isSelected ? "bg-sky-400" : "bg-emerald-500"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Has reviews
            </span>
            <button
              type="button"
              onClick={() => {
                var now = new Date();
                var ym = now.toISOString().slice(0, 7);
                setViewYear(now.getFullYear());
                onChange(ym);
                setOpen(false);
              }}
              className="font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
            >
              Current month
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
