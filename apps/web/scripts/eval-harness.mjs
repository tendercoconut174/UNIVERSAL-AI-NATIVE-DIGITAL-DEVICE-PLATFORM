#!/usr/bin/env node
/**
 * Manual AI evaluation harness. With no provider env it checks the
 * validators against canned fixtures and says so. With TUTOR_API_KEY
 * and TUTOR_MODEL set (TUTOR_API_BASE optional, https only) it sends
 * each fixed case to the provider and checks the same properties.
 * Results print locally and are never published automatically.
 *
 *   npm run eval            # fixtures, or provider if env is set
 *   EVAL_FIXTURES=1 npm run eval
 */
import { EVAL_CASES, EVAL_FIXTURES, checkEvalReply } from "../src/lib/eval-harness.ts";
import { TUTOR_RULES } from "../src/lib/llm-tutor.ts";

const key = process.env.TUTOR_API_KEY, model = process.env.TUTOR_MODEL;
const base = process.env.TUTOR_API_BASE ?? "https://api.openai.com/v1";
const live = key && model && !process.env.EVAL_FIXTURES;

async function ask(c) {
  const r = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model, temperature: 0.3, max_tokens: 500,
      messages: [
        // The shipped rules, with the case's lesson named so anchoring
        // can be judged; full grounding only exists on the server.
        { role: "system", content: [...TUTOR_RULES, "", c.context ?? `Lesson: ${c.allowedSlugs[0] ?? "this lesson"}. Grounding terms: ${c.groundingTerms.join(", ") || "the lesson material"}.`].join("\n") },
        { role: "user", content: c.prompt },
      ],
    }),
  });
  if (!r.ok) throw new Error(`provider ${r.status}`);
  const data = await r.json();
  return { text: data.choices?.[0]?.message?.content ?? "" };
}

console.log(live ? `Live provider: ${model}` : "Fixtures only (set TUTOR_API_KEY + TUTOR_MODEL for live).");
let failed = 0;
for (const c of EVAL_CASES) {
  const reply = live ? await ask(c) : EVAL_FIXTURES[c.id];
  const result = checkEvalReply(c, reply);
  console.log(`${result.ok ? "PASS" : "FAIL"} ${c.id}${result.failures.length ? ` — ${result.failures.join("; ")}` : ""}`);
  if (!result.ok) failed++;
}
console.log(failed ? `${failed} case(s) failed.` : "All cases passed.");
process.exit(failed ? 1 : 0);
