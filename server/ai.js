// Server-side AI helper (Gemini primary, Mistral fallback) + deterministic fallback

function extractJson(raw) {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Calls Google Gemini Free API (gemini-2.5-flash) using GEMINI_API_KEY from .env.
 * Returns null if no key is configured or if the upstream request fails.
 */
export async function callGeminiJson(systemPrompt, userPrompt) {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && !geminiKey.includes("your-google")) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.3,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return { data: extractJson(text), provider: "Gemini 2.5 Flash" };
        }
      }
    } catch {
      // fall through to Mistral
    }
  }

  const mistralKey = process.env.MISTRAL_API_KEY;
  if (mistralKey && !mistralKey.includes("your-mistral")) {
    try {
      const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + mistralKey,
        },
        body: JSON.stringify({
          model: "open-mistral-7b",
          temperature: 0.3,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt + " Return ONLY valid JSON." },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content;
        if (text) {
          return { data: extractJson(text), provider: "Mistral 7B (Free)" };
        }
      }
    } catch {
      // fall through to deterministic fallback
    }
  }

  return null;
}

/**
 * Deterministic fallback for Comment Coach when GEMINI_API_KEY is unset or unavailable.
 */
export function buildFallbackCoach({
  output_quality,
  attendance,
  teamwork,
  comment = "",
}) {
  const trimmed = String(comment || "").trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const dims = [
    { label: "Output Quality", val: Number(output_quality) },
    { label: "Attendance", val: Number(attendance) },
    { label: "Teamwork", val: Number(teamwork) },
  ];
  const lowest = [...dims].sort((a, b) => a.val - b.val)[0];
  const highest = [...dims].sort((a, b) => b.val - a.val)[0];
  const avg = (dims[0].val + dims[1].val + dims[2].val) / 3;

  const issues = [];
  if (words < 8) {
    issues.push("Comment is too brief; include at least one concrete example from this month.");
  }
  if (/\b(good|nice|great|ok|fine|bad|poor)\b/i.test(trimmed) && words < 15) {
    issues.push("Uses general adjectives without specific observable behaviors or metrics.");
  }
  if (/\b(always|never)\b/i.test(trimmed)) {
    issues.push("Avoid absolute words like 'always' or 'never'; cite specific incidents instead.");
  }

  let consistency_warning = null;
  const positiveTone = /\b(good|great|excellent|awesome|solid|strong)\b/i.test(trimmed);
  const negativeTone = /\b(improve|late|miss|delay|issue|concern|poor|problem)\b/i.test(trimmed);

  if (lowest.val <= 2 && positiveTone && !negativeTone) {
    consistency_warning = `${lowest.label} is scored ${lowest.val}/5, but the comment reads purely positive. Explain the gap.`;
  } else if (avg >= 4.5 && negativeTone && !positiveTone) {
    consistency_warning = `Scores average ${avg.toFixed(1)}/5, yet the comment focuses only on issues. Balance with key wins.`;
  }

  const base = trimmed || "Completed monthly performance check-in.";
  const improved_comment =
    avg >= 4.3
      ? `${base} Strongest execution in ${highest.label} (${highest.val}/5), supporting reliable cold-chain operations across the team.`
      : `${base} Demonstrated solid ${highest.label} (${highest.val}/5); next month's focus is improving ${lowest.label} (${lowest.val}/5) with clear weekly milestones.`;

  return {
    improved_comment,
    issues,
    consistency_warning,
    provider: "Fallback Coach (set GEMINI_API_KEY or MISTRAL_API_KEY in .env)",
  };
}

/**
 * Deterministic fallback for Growth Summary when GEMINI_API_KEY is unset or unavailable.
 */
export function buildFallbackSummary(reviews = []) {
  const sorted = [...reviews].sort((a, b) => a.month.localeCompare(b.month));
  if (sorted.length === 0) {
    return {
      summary: "No monthly reviews recorded yet.",
      improving_areas: [],
      declining_areas: [],
      goals: [
        "Align with your manager on monthly Output Quality, Attendance, and Teamwork targets.",
        "Document two operational wins before the next monthly check-in.",
      ],
      provider: "Fallback Summary (set GEMINI_API_KEY or MISTRAL_API_KEY in .env)",
    };
  }

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const improving_areas = [];
  const declining_areas = [];

  const keys = [
    { key: "output_quality", label: "Output Quality" },
    { key: "attendance", label: "Attendance" },
    { key: "teamwork", label: "Teamwork" },
  ];

  for (const { key, label } of keys) {
    const diff = last[key] - first[key];
    if (diff > 0) improving_areas.push(`${label} (+${diff} from ${first[key]} to ${last[key]})`);
    else if (diff < 0) declining_areas.push(`${label} (${diff} from ${first[key]} to ${last[key]})`);
  }

  const latestAvg = (
    (last.output_quality + last.attendance + last.teamwork) /
    3
  ).toFixed(2);

  const lowestLatest = keys
    .map((k) => ({ label: k.label, val: last[k.key] }))
    .sort((a, b) => a.val - b.val)[0];

  return {
    summary: `Across ${sorted.length} monthly check-in(s), your latest overall average is ${latestAvg}/5 (${last.month}).`,
    improving_areas:
      improving_areas.length > 0
        ? improving_areas
        : ["Scores have remained steady across recent check-ins."],
    declining_areas,
    goals: [
      `Focus on raising ${lowestLatest.label} (currently ${lowestLatest.val}/5) through one measurable weekly habit.`,
      "Review manager feedback from the latest check-in and share a mid-month progress update.",
    ],
    provider: "Fallback Summary (set GEMINI_API_KEY or MISTRAL_API_KEY in .env)",
  };
}
