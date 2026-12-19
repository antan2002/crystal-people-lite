import React, { useState } from "react";
import { employeeToSessionUser } from "../data";
import { CrystalLogo } from "./CrystalLogo";
import { Icon } from "./Icon";

export function LoginView({ loginEmployees, manager, onLogin }) {
  const [selectedEmpId, setSelectedEmpId] = useState(loginEmployees[0]?.id || "");

  const selectedEmployee =
    loginEmployees.find((e) => e.id === selectedEmpId) || loginEmployees[0];

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-50 via-slate-50 to-slate-100">
      <div className="w-full max-w-4xl">
        {/* Brand Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white border border-slate-200/80 shadow-xs mb-5">
            <CrystalLogo className="w-7 h-7" />
            <div className="text-left">
              <p className="text-xs font-bold tracking-wider uppercase text-slate-900">
                Crystal Group
              </p>
              <p className="text-[11px] text-slate-500 -mt-0.5">
                Cold Chain Solution Company
              </p>
            </div>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Crystal People <span className="text-sky-600">Lite</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            Monthly performance check-ins for Crystal Group. Sign in as Manager or as any employee.
          </p>
        </div>

        {/* Role Cards: 1 Manager + 5 Employees */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Manager Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_10px_28px_rgba(15,23,42,0.04)] p-7 flex flex-col justify-between hover:border-sky-300 transition-all">
            <div>
              <div className="flex items-center justify-between mb-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-900 text-white">
                  <Icon name="verified_user" className="text-[15px] text-sky-400" />
                  Manager (1 Account)
                </span>
                <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1">
                  <Icon name="groups" className="text-[16px] text-slate-400" />
                  20 Team Members
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                {manager ? manager.name : "Manager"}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {manager ? manager.title + " · " + manager.email : "Loading manager account..."}
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <Icon name="check_circle" className="text-[17px] text-sky-600 mt-0.5 shrink-0" />
                  <span>
                    Score employees monthly (1 to 5) on Output Quality, Attendance, and Teamwork
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Icon name="auto_awesome" className="text-[17px] text-sky-600 mt-0.5 shrink-0" />
                  <span>
                    Use AI Comment Coach to spot vague wording and score mismatches
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Icon name="verified" className="text-[17px] text-sky-600 mt-0.5 shrink-0" />
                  <span>
                    Enforces duplicate-review protection (one review per employee per month)
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => manager && onLogin({ ...manager, userRole: "manager" })}
              disabled={!manager}
              className="mt-8 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Sign in as Manager
              <Icon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>

          {/* Employee Card (5 Hardcoded Employees) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_10px_28px_rgba(15,23,42,0.04)] p-7 flex flex-col justify-between hover:border-sky-300 transition-all">
            <div>
              <div className="flex items-center justify-between mb-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/80">
                  <Icon name="person" className="text-[15px]" />
                  Employee ({loginEmployees.length} Accounts)
                </span>
                <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1">
                  <Icon name="timeline" className="text-[16px] text-sky-500" />
                  Score Timeline
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                Sign in as Employee
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Pick one of the {loginEmployees.length} hardcoded employee accounts to view their timeline and AI Growth Summary.
              </p>

              {selectedEmployee && (
                <>
                  <div className="mt-5">
                    <label
                      htmlFor="employee-select"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Select Employee
                    </label>
                    <select
                      id="employee-select"
                      value={selectedEmpId}
                      onChange={(e) => setSelectedEmpId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
                    >
                      {loginEmployees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-sky-100 text-sky-700 font-bold flex items-center justify-center shrink-0">
                      {selectedEmployee.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {selectedEmployee.name}
                      </p>
                      <p className="mt-0.5 truncate text-slate-500">
                        {selectedEmployee.role} · {selectedEmployee.email}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              disabled={!selectedEmployee}
              onClick={() =>
                selectedEmployee && onLogin(employeeToSessionUser(selectedEmployee))
              }
              className="mt-8 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Sign in as {selectedEmployee ? selectedEmployee.name.split(" ")[0] : "Employee"}
              <Icon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>
        </div>

        <p className="mt-7 text-center text-xs text-slate-400">
          Secure monthly performance check-ins
        </p>
      </div>
    </div>
  );
}
