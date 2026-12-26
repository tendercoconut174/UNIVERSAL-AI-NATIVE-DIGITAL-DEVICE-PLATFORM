// Plays every challenge in a real browser: the start must not count as solved, and the given solution must.
// Usage: node scripts/check-challenges.mjs [site] [id or domain…]
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const [site = "http://localhost:3000", ...only] = process.argv.slice(2);
const { DOMAINS } = await import("../src/domains/index.ts");
const queue = DOMAINS.flatMap((d) => d.challenges.map((c) => ({ ...c, domain: d.id, key: d.bareKeys ? c.id : `${d.id}:${c.id}` }))).filter((c) => !only.length || only.includes(c.id) || only.includes(c.domain));
const browser = await chromium.launch();
let bad = 0;
await Promise.all([1, 2, 3].map(async () => {
  for (let c; (c = queue.shift()); ) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
    const readouts = async () => (await page.locator("#bench dl > div").allInnerTexts()).map((t) => t.replace(/\s+/g, " ")).join(" | ");
    await page.goto(`${site}/${c.domain}/learn/${c.slug}#more`);
    const card = page.locator(`[data-challenge="${c.key}"]`);
    const state = () => card.getAttribute("data-solved");
    await page.locator("#bench dl").first().waitFor();
    await card.getByRole("button", { name: "Take it on" }).click();
    await page.waitForTimeout(700);
    const before = await state();
    const from = await readouts();
    await card.getByRole("button", { name: "Hint" }).click();
    await card.getByRole("button", { name: "Show one solution" }).click();
    const after = await page.waitForFunction((id) => document.querySelector(`[data-challenge="${id}"]`).dataset.solved === "true", c.key, { timeout: 40000 }).then(() => "true", () => "false");
    const ok = before === "false" && after === "true";
    if (!ok) bad++;
    console.log(`${ok ? "ok " : "BAD"} ${c.id}${ok ? "" : `\n   start (${before}): ${from}\n   solution (${after}): ${await readouts()}`}`);
    await page.context().close();
  }
}));
console.log(`${bad} with problems`);
await browser.close();
process.exit(bad ? 1 : 0);
