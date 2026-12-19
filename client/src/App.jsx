import React, { useEffect, useState } from "react";
import { createEmployee, createReview, getEmployees, getReviews } from "./api";
import { acknowledgeReview, getAcknowledgedMap, getGoalMap, toggleGoal } from "./storage";
import { CrystalLogo } from "./components/CrystalLogo";
import { EmployeeDashboard } from "./components/EmployeeDashboard";
import { Icon } from "./components/Icon";
import { LoginView } from "./components/LoginView";
import { ManagerDashboard } from "./components/ManagerDashboard";
import { ManagerAnalytics } from "./components/ExtraViews";
import { TeamDirectory } from "./components/TeamDirectory";
import { EmployeeGoals } from "./components/EmployeeGoals";

function Toast({ toast, onClose }) {
  if (!toast) return null;
  const ok = toast.type === "success";
  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full">
      <div className={"rounded-2xl border shadow-lg p-4 flex items-start gap-3 " + (ok ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200")}>
        <Icon name={ok ? "check_circle" : "error"} className={"text-[20px] " + (ok ? "text-emerald-600" : "text-rose-600")} />
        <p className={"flex-1 text-xs font-medium " + (ok ? "text-emerald-900" : "text-rose-900")}>{toast.message}</p>
        <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer"><Icon name="close" className="text-[16px]" /></button>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [toast, setToast] = useState(null);
  const [acks, setAcks] = useState(getAcknowledgedMap);
  const [goals, setGoals] = useState(getGoalMap);
  const [view, setView] = useState("main");
  const [employees, setEmployees] = useState([]);
  const [loginEmployees, setLoginEmployees] = useState([]);
  const [manager, setManager] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [dataSource, setDataSource] = useState("local");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([getEmployees(), getReviews()])
      .then(([empRes, revRes]) => {
        if (!active) return;
        const allEmps = empRes.employees || [];
        setEmployees(allEmps);
        setLoginEmployees(empRes.loginEmployees || allEmps);
        if (empRes.manager) setManager(empRes.manager);
        setReviews(revRes.reviews || []);
        setDataSource(revRes.source || "local");

      })
      .catch((err) => {
        if (!active) return;
        setLoadError("We couldn't load your workspace right now. Please refresh and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    if (typeof window !== "undefined") {
      window.clearTimeout(window.__crystalToast);
      window.__crystalToast = window.setTimeout(() => setToast(null), 4200);
    }
  };

  const handleCreateReview = async (input) => {
    const res = await createReview(input);
    setDataSource(res.source || "local");
    setReviews((prev) => [res.review, ...prev]);
    return res;
  };

  const handleCreateEmployee = async (input) => {
    const res = await createEmployee(input);
    setEmployees((prev) => [...prev, res.employee].sort((a, b) => a.id.localeCompare(b.id)));
    setLoginEmployees((prev) => [...prev, res.employee].sort((a, b) => a.id.localeCompare(b.id)));
    return res;
  };

  const handleAcknowledge = (reviewId) => {
    setAcks(acknowledgeReview(reviewId));
    notify("Review acknowledged. Your manager can see it was read.");
  };

  const handleToggleGoal = (employeeId, month, goalKey) => {
    setGoals(toggleGoal(employeeId, month, goalKey));
  };

  useEffect(() => {
    if (!user) return;
    const req = user.userRole === "employee" ? getReviews({ employee_id: user.id }) : getReviews();
    req.then((res) => {
      setReviews(res.reviews || []);
      setDataSource(res.source || "local");
    }).catch(() => {});
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 animate-pulse">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="h-8 w-64 rounded-lg bg-slate-200" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-24 rounded-2xl bg-slate-200" />
            <div className="h-24 rounded-2xl bg-slate-200" />
            <div className="h-24 rounded-2xl bg-slate-200" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 h-96 rounded-2xl bg-slate-200" />
            <div className="lg:col-span-7 h-96 rounded-2xl bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm">
          <Icon name="error" className="text-[32px] text-rose-500 mb-2" />
          <p className="text-base font-bold text-slate-900">Something went wrong</p>
          <p className="text-sm text-slate-600 mt-2">{loadError}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer">
            Refresh
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView
          loginEmployees={loginEmployees}
          manager={manager}
          onLogin={(u) => { setUser(u); setView("main"); }}
        />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  const isManager = user.userRole === "manager";
  const navItems = isManager
    ? [
        { id: "main", label: "Check-ins", icon: "fact_check" },
        { id: "analytics", label: "Analytics", icon: "monitoring" },
        { id: "team", label: "Team", icon: "groups" },
      ]
    : [
        { id: "main", label: "My Timeline", icon: "timeline" },
        { id: "goals", label: "My Goals", icon: "track_changes" },
      ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-slate-900 text-slate-300 border-r border-slate-800 sticky top-0 h-screen">
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-800">
          <CrystalLogo className="w-8 h-8" />
          <div>
            <p className="text-sm font-bold text-white font-display">Crystal People</p>
            <p className="text-[10px] text-slate-400">Cold Chain Operations</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(function (item) {
            const active = view === item.id;
            return (
              <button key={item.id} type="button" onClick={() => setView(item.id)} className={"w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer " + (active ? "bg-sky-600 text-white" : "hover:bg-slate-800 hover:text-white")}>
                <Icon name={item.icon} className="text-[18px]" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-800 text-[11px] text-slate-500">
          Signed in as
          <p className="font-semibold text-slate-300 truncate">{user.name}</p>
          <p className="capitalize">{user.userRole}</p>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CrystalLogo className="w-8 h-8" />
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold text-slate-900 font-display">
                Crystal People <span className="text-sky-600">Lite</span>
              </span>
              <span className="hidden sm:inline-block text-xs text-slate-400">
                · Cold Chain Operations
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">



            <div className="hidden sm:flex flex-col text-right pr-1">
              <span className="text-xs font-semibold text-slate-900">
                {user.name}
              </span>
              <span className="text-[11px] text-slate-500 capitalize">
                {user.userRole} · {user.title}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setUser(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <Icon name="logout" className="text-[16px]" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {isManager ? (
          view === "analytics" ? (
            <ManagerAnalytics employees={employees} reviews={reviews} />
          ) : view === "team" ? (
            <TeamDirectory employees={employees} onCreateEmployee={handleCreateEmployee} notify={notify} />
          ) : (
            <ManagerDashboard
              employees={employees}
              reviews={reviews}
              onCreateReview={handleCreateReview}
              acks={acks}
              notify={notify}
            />
          )
        ) : view === "goals" ? (
          <EmployeeGoals user={user} reviews={reviews} goals={goals} onToggleGoal={handleToggleGoal} />
        ) : (
          <EmployeeDashboard
            user={user}
            reviews={reviews}
            acks={acks}
            onAcknowledge={handleAcknowledge}
            goals={goals}
            onToggleGoal={handleToggleGoal}
          />
        )}
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    </div>
  );
}
