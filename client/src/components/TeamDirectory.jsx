import React, { useMemo, useState } from "react";

export function TeamDirectory({ employees, onCreateEmployee, notify }) {
  const [form, setForm] = useState({ id: "", name: "", email: "", role: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("name");

  const rows = useMemo(function () {
    var q = query.toLowerCase();
    var list = employees.filter(function (e) {
      return (e.name + " " + e.email + " " + e.role + " " + e.id).toLowerCase().indexOf(q) >= 0;
    });
    list.sort(function (a, b) {
      if (sort === "id") return a.id.localeCompare(b.id);
      if (sort === "role") return a.role.localeCompare(b.role);
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [employees, query, sort]);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onCreateEmployee(form);
      notify("Employee added to the team roster.");
      setForm({ id: "", name: "", email: "", role: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add employee");
    } finally {
      setBusy(false);
    }
  }

  function field(key, label) {
    var placeholder = key === "id" ? "emp-21" : key === "email" ? "name@crystalgroup.in" : label;
    return (
      <label className="block">
        <span className="block text-xs font-semibold text-slate-700 mb-1">{label}</span>
        <input value={form[key]} onChange={function (e) { setForm(Object.assign({}, form, { [key]: e.target.value })); }} placeholder={placeholder} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
      </label>
    );
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Team Directory</h1>
        <p className="text-sm text-slate-500 mt-1">
          {employees.length} people. Add employees below; the API validates names, email, and emp-## ID format.
        </p>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-sm font-bold text-slate-900">Roster</h2>
            <input value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder="Search roster..." className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>
          <div className="overflow-x-auto max-h-[560px]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-2">ID</th>
                  <th className="py-2">Name</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">Email</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(function (e) {
                  return (
                    <tr key={e.id} className="border-b border-slate-100">
                      <td className="py-2 font-mono text-xs text-slate-500">{e.id}</td>
                      <td className="py-2 font-semibold text-slate-900">{e.name}</td>
                      <td className="py-2 text-slate-600">{e.role}</td>
                      <td className="py-2 text-xs text-slate-500">{e.email}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Add employee</h2>
          <p className="text-xs text-slate-500 mb-4">Persisted to Supabase when configured.</p>
          <form onSubmit={submit} className="space-y-3">
            {field("id", "Employee ID")}
            {field("name", "Full name")}
            {field("role", "Role")}
            {field("email", "Email")}
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-slate-900 text-white text-sm font-semibold py-2.5 cursor-pointer disabled:opacity-60">
              {busy ? "Adding..." : "Add to roster"}
            </button>
          </form>

        </section>
      </div>
    </div>
  );
}
