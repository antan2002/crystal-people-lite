import "./env.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import {
  buildFallbackCoach,
  buildFallbackSummary,
  callGeminiJson,
} from "./ai.js";
import { isSupabaseConfigured, supabase } from "./supabase.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);

const allowedOrigins = [
  "http://localhost:5173",
  "https://crystal-people-frontend.onrender.com",
  "https://crystal-people-lite-sz7p.onrender.com",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured,
    geminiConfigured: Boolean(
      process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes("your-google")
    ),
    mistralConfigured: Boolean(
      process.env.MISTRAL_API_KEY && !process.env.MISTRAL_API_KEY.includes("your-mistral")
    ),
  });
});

function normalizeEmployeeId(value) {
  return String(value || "").trim().toLowerCase();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function nextEmployeeId(list) {
  const maxNum = (list || []).reduce((max, e) => {
    const m = String(e.id || "").match(/^emp-(\d+)$/i);
    const n = m ? Number(m[1]) : 0;
    return Math.max(max, n);
  }, 0);
  return `emp-${String(maxNum + 1).padStart(2, "0")}`;
}

// List employees + manager from Supabase (no hardcoded accounts)
app.get("/api/employees", async (_req, res) => {
  if (!supabase) {
    return res.status(503).json({ error: "Supabase is not configured." });
  }
  const { data, error } = await supabase
    .from("employees")
    .select("id, name, email, role")
    .order("id", { ascending: true });
  if (error) {
    return res.status(500).json({ error: `Failed to load employees: ${error.message}` });
  }
  const all = Array.isArray(data) ? data : [];
  const managerRow = all.find((e) => e.role === "manager") || null;
  const manager = managerRow
    ? { ...managerRow, userRole: "manager", title: "Operations Director, Cold Chain" }
    : null;
  const employees = all.filter((e) => e.role !== "manager");
  return res.json({
    employees,
    loginEmployees: employees,
    manager,
    source: "supabase",
  });
});

// Add a new employee (manager action). Persists to Supabase when configured.
app.post("/api/employees", async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const role = String(req.body?.role || "").trim();
  let id = normalizeEmployeeId(req.body?.id);

  if (!name || !email || !role) {
    return res.status(400).json({ error: "name, email, and role are required." });
  }
  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({ error: "Name must be 2-80 characters." });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }
  if (role.length < 2 || role.length > 80) {
    return res.status(400).json({ error: "Role must be 2-80 characters." });
  }

  if (!supabase) {
    return res.status(503).json({ error: "Supabase is not configured." });
  }
  {
    const { data: existing, error: existingErr } = await supabase
      .from("employees")
      .select("id, email")
      .order("id", { ascending: true });
    if (existingErr) {
      return res.status(500).json({ error: `Failed to read employees: ${existingErr.message}` });
    }

    const list = Array.isArray(existing) ? existing : [];
    if (!id) id = nextEmployeeId(list);
    if (!/^emp-\d{2,}$/i.test(id)) {
      return res.status(400).json({ error: "Employee ID must use format emp-NN (emp- followed by numbers)." });
    }
    if (list.some((e) => normalizeEmployeeId(e.id) === id)) {
      return res.status(409).json({ error: `Employee ID ${id} already exists.` });
    }
    if (list.some((e) => String(e.email || "").toLowerCase() === email)) {
      return res.status(409).json({ error: "An employee with this email already exists." });
    }

    const payload = { id, name, email, role };
    const { data, error } = await supabase
      .from("employees")
      .insert(payload)
      .select("id, name, email, role")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({ error: "Employee ID or email already exists." });
      }
      return res.status(500).json({ error: error.message || "Failed to add employee." });
    }
    return res.status(201).json({ employee: data, source: "supabase" });
  }

});

// List monthly reviews (optionally filter by employee_id or month)
app.get("/api/reviews", async (req, res) => {
  const { employee_id, month } = req.query;

  if (!supabase) {
    return res.status(503).json({ error: "Supabase is not configured." });
  }
  {
    let query = supabase
      .from("reviews")
      .select("id, employee_id, month, output_quality, attendance, teamwork, comment, created_at")
      .order("month", { ascending: false })
      .order("created_at", { ascending: false });

    if (employee_id) query = query.eq("employee_id", String(employee_id));
    if (month) query = query.eq("month", String(month));

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      return res.json({ reviews: data, source: "supabase" });
    }

    return res.status(500).json({ error: `Failed to load reviews: ${error.message}` });
  }
});

// Create a monthly review with duplicate-review protection (unique employee_id + month)
app.post("/api/reviews", async (req, res) => {
  const {
    employee_id,
    month,
    output_quality,
    attendance,
    teamwork,
    comment,
  } = req.body || {};

  if (!employee_id || !month || !String(comment || "").trim()) {
    return res.status(400).json({
      error: "employee_id, month, and comment are required.",
    });
  }

  const scores = [output_quality, attendance, teamwork].map(Number);
  if (scores.some((n) => !Number.isInteger(n) || n < 1 || n > 5)) {
    return res.status(400).json({
      error: "output_quality, attendance, and teamwork must be integers between 1 and 5.",
    });
  }

  if (!supabase) {
    return res.status(503).json({ error: "Supabase is not configured." });
  }
  {
    // Check for duplicate review first
    const { data: existing } = await supabase
      .from("reviews")
      .select("id")
      .eq("employee_id", employee_id)
      .eq("month", month)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({
        error: `Duplicate review blocked: employee has already been reviewed for ${month}.`,
      });
    }

    const { data, error } = await supabase
      .from("reviews")
      .insert({
        employee_id,
        month,
        output_quality: scores[0],
        attendance: scores[1],
        teamwork: scores[2],
        comment: String(comment).trim(),
      })
      .select("id, employee_id, month, output_quality, attendance, teamwork, comment, created_at")
      .single();

    if (!error && data) {
      return res.status(201).json({ review: data, source: "supabase" });
    }

    if (error && error.code === "23505") {
      return res.status(409).json({
        error: `Duplicate review blocked: employee has already been reviewed for ${month}.`,
      });
    }

    return res.status(500).json({
      error: error ? error.message : "Failed to insert review into Supabase.",
    });
  }

});

// AI Feature A: Comment Coach
app.post("/api/coach", async (req, res) => {
  try {
    const {
      output_quality,
      attendance,
      teamwork,
      comment = "",
      employee_name = "Employee",
      employee_role = "Team Member",
    } = req.body || {};

    const systemPrompt = `You are an HR & Operations Performance Coach for Crystal Group (Cold Chain).
Analyze a manager's draft monthly review comment alongside 3 scores (1-5): Output Quality, Attendance, Teamwork.
Return ONLY valid JSON with this exact shape:
{
  "improved_comment": "2-3 clear, specific, constructive sentences preserving the manager's facts",
  "issues": ["list of vague or biased wording issues found, or empty array [] if none"],
  "consistency_warning": "short warning string if comment tone contradicts the numeric scores, or null if consistent"
}`;

    const userPrompt = `Employee: ${employee_name} (${employee_role})
Scores (1-5): Output Quality=${output_quality}, Attendance=${attendance}, Teamwork=${teamwork}
Draft Comment: "${comment || "(empty)"}"`;

    const ai = await callGeminiJson(systemPrompt, userPrompt);
    if (ai) {
      return res.json({
        improved_comment: ai.data.improved_comment || comment,
        issues: Array.isArray(ai.data.issues) ? ai.data.issues : [],
        consistency_warning: ai.data.consistency_warning || null,
        provider: ai.provider,
      });
    }

    return res.json(
      buildFallbackCoach({ output_quality, attendance, teamwork, comment })
    );
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Comment Coach failed",
    });
  }
});

// AI Feature B: Growth Summary (last 6 reviews)
app.post("/api/summary", async (req, res) => {
  try {
    const { reviews = [], employee_name = "Employee", employee_role = "Team Member" } =
      req.body || {};

    const lastSix = [...reviews]
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);

    const systemPrompt = `You are a supportive Career & Operations Coach for Crystal Group (Cold Chain).
Analyze an employee's last 6 monthly reviews (scores 1-5 on Output Quality, Attendance, Teamwork + comments).
Return ONLY valid JSON with this exact shape:
{
  "summary": "2 concise sentences summarizing overall trajectory",
  "improving_areas": ["1 to 3 areas trending up or consistently strong"],
  "declining_areas": ["0 to 2 areas trending down or needing attention"],
  "goals": ["exactly 2 concrete, measurable goals for next month"]
}`;

    const userPrompt = `Employee: ${employee_name} (${employee_role})
Last ${lastSix.length} Reviews: ${JSON.stringify(
      lastSix.map((r) => ({
        month: r.month,
        output_quality: r.output_quality,
        attendance: r.attendance,
        teamwork: r.teamwork,
        comment: r.comment,
      }))
    )}`;

    const ai = await callGeminiJson(systemPrompt, userPrompt);
    if (ai) {
      return res.json({
        summary: ai.data.summary || "",
        improving_areas: Array.isArray(ai.data.improving_areas)
          ? ai.data.improving_areas
          : [],
        declining_areas: Array.isArray(ai.data.declining_areas)
          ? ai.data.declining_areas
          : [],
        goals: Array.isArray(ai.data.goals) ? ai.data.goals.slice(0, 2) : [],
        provider: ai.provider,
      });
    }

    return res.json(buildFallbackSummary(lastSix));
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Growth Summary failed",
    });
  }
});

// AI Feature C: Monthly team report + attention alerts
app.post("/api/team-report", async (req, res) => {
  try {
    var reviews = Array.isArray(req.body?.reviews) ? req.body.reviews : [];
    var employees = Array.isArray(req.body?.employees) ? req.body.employees : [];
    var month = String(req.body?.month || "");
    var names = {};
    employees.forEach(function (e) { names[e.id] = e.name; });

    var byEmp = {};
    reviews.forEach(function (r) {
      if (!byEmp[r.employee_id]) byEmp[r.employee_id] = [];
      byEmp[r.employee_id].push(r);
    });
    var attention = [];
    Object.keys(byEmp).forEach(function (id) {
      var list = byEmp[id].sort(function (a, b) { return a.month.localeCompare(b.month); });
      for (var i = 2; i < list.length; i++) {
        var a = (list[i-2].output_quality + list[i-2].attendance + list[i-2].teamwork) / 3;
        var b = (list[i-1].output_quality + list[i-1].attendance + list[i-1].teamwork) / 3;
        var c = (list[i].output_quality + list[i].attendance + list[i].teamwork) / 3;
        if (b < a && c < b) {
          attention.push({ employee_id: id, name: names[id] || id, from: Number(a.toFixed(2)), current: Number(c.toFixed(2)) });
          break;
        }
      }
    });

    var avg = reviews.length
      ? reviews.reduce(function (s, r) { return s + (r.output_quality + r.attendance + r.teamwork) / 3; }, 0) / reviews.length
      : 0;
    var scored = Object.keys(byEmp).map(function (id) {
      var list = byEmp[id];
      return list.reduce(function (s, r) { return s + (r.output_quality + r.attendance + r.teamwork) / 3; }, 0) / list.length;
    });
    var spread = scored.length ? Math.max.apply(null, scored) - Math.min.apply(null, scored) : 0;

    var systemPrompt = "You are an operations coach for Crystal Group cold chain. Return ONLY JSON: {\"summary\":\"2 sentences\",\"recommendations\":[\"2 actions\"]}";
    var userPrompt = "Month: " + month + "\nReviews: " + reviews.length + "\nAverage: " + avg.toFixed(2) + "/5\nAttention: " + JSON.stringify(attention) + "\nScore spread: " + spread.toFixed(2);

    var ai = await callGeminiJson(systemPrompt, userPrompt);
    if (ai && ai.data) {
      return res.json({
        summary: ai.data.summary || "Team report generated.",
        recommendations: Array.isArray(ai.data.recommendations) ? ai.data.recommendations.slice(0, 2) : [],
        attention: attention,
        provider: ai.provider,
      });
    }
    return res.json({
      summary: "Across " + reviews.length + " reviews for " + month + ", the team average is " + avg.toFixed(2) + "/5. " + attention.length + " employee(s) show a two-month decline.",
      recommendations: [
        attention.length ? "Schedule a check-in with " + attention[0].name + " this week." : "Keep current coaching cadence.",
        spread > 0 && spread < 0.4 ? "Recalibrate scoring: averages are very uniform across the team." : "Share one team win in the next all-hands.",
      ],
      attention: attention,
      provider: "Fallback report (AI temporarily unavailable / rate-limited)",
    });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Team report failed" });
  }
});

// Serve built React frontend in production if client/dist exists
const clientDist = path.resolve(__dirname, "../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(
    `[Crystal People API] Running on http://localhost:${PORT} (Supabase: ${
      isSupabaseConfigured ? "LIVE" : "LOCAL FALLBACK"
    })`
  );
});
