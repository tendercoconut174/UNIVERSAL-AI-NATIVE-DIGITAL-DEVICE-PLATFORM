// Runs the code of every bench in a real browser and compares what it prints with what the bench shows,
// at the starting settings and after each experiment. Usage: node scripts/check-code.mjs [site] [domain or domain/slug…]
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");

const [site = "http://localhost:3000", ...only] = process.argv.slice(2);
const { DOMAINS } = await import("../src/domains/index.ts");
const slugs = DOMAINS.flatMap((d) => (d.withCode ?? []).map((s) => `${d.id}/${s}`)).filter((s) => !only.length || only.includes(s) || only.includes(s.split("/")[0]));
const browser = await chromium.launch();
let bad = 0, same = 0;
const queue = [...slugs];
await Promise.all([1, 2, 3].map(async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const pairs = (sel) => page.locator(sel).evaluateAll((ds) => ds.map((d) => [d.querySelector("dt").textContent, d.querySelector("dd").textContent]));
  for (let slug; (slug = queue.shift()); ) {
    await page.goto(`${site}/${slug.includes("/lab-") ? slug.replace("/lab-", "/labs/") : slug.replace("/", "/learn/") + "#try"}`);
    const bench = page.locator("#bench");
    await bench.getByRole("button", { name: "Show the code" }).click({ timeout: 60000 });
    const guided = page.locator("[data-experiments]");
    const n = +(await guided.getAttribute("data-experiments"));
    let hits = 0;
    for (let i = -1; i < n; i++) {
      if (i > 0) await guided.getByRole("button", { name: "Next one" }).click();
      if (i >= 0) await guided.locator("[data-show]").click();
      else if (await bench.getByRole("button", { name: "One step" }).count()) for (let k = 0; k < 3; k++) await bench.getByRole("button", { name: "One step" }).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(400);
      const pause = bench.getByRole("button", { name: "Pause" });
      if (await pause.count()) { await page.waitForTimeout(900); await pause.first().click({ timeout: 5000 }).catch(() => {}); await pause.first().waitFor({ state: "hidden", timeout: 10000 }); await page.waitForTimeout(300); }
      await bench.getByRole("button", { name: "Run the code" }).click();
      const out = bench.locator("[data-output]");
      await page.waitForTimeout(100);
      await out.waitFor({ timeout: 65000 });
      const error = await out.locator("p.font-mono").allTextContents();
      if (error.length) { bad++; console.log(`${slug} [${i}] ERROR ${error}`); continue; }
      const shown = Object.fromEntries(await pairs("#bench dl:not([data-output] dl) > div"));
      for (const [k, v] of await pairs("#bench [data-output] dl > div")) {
        if (!(k in shown) || shown[k] === "?" || (await bench.locator("[data-idle=true]").count())) continue;
        if (shown[k] === v) { hits++; same++; } else { bad++; console.log(`${slug} [${i}] ${k}: bench ${shown[k]}, code ${v}`); }
      }
    }
    console.log(`${slug}: ${hits} equal${hits ? "" : ". Printed: " + (await pairs("#bench [data-output] dl > div")).map((x) => x.join(" = ")).join("; ").slice(0, 420)}`);
  }
}));
console.log(`${same} equal, ${bad} different`);
await browser.close();
process.exit(bad ? 1 : 0);
