// Plays every prediction in a real browser and prints what the bench measured, so that the explanations can be compared with it.
// Usage: node scripts/check-predictions.mjs [site] [domain or domain/slug…]
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const [site = "http://localhost:3000", ...only] = process.argv.slice(2);
const { DOMAINS } = await import("../src/domains/index.ts");
const queue = DOMAINS.flatMap((d) => Object.keys(d.exercises.predictions).map((s) => `${d.id}/${s}`)).filter((s) => !only.length || only.includes(s) || only.includes(s.split("/")[0]));
const browser = await chromium.launch();
let bad = 0;
await Promise.all([1, 2, 3].map(async () => {
  for (let slug; (slug = queue.shift()); ) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
    try {
      await page.goto(`${site}/${slug.replace("/", "/learn/")}#more`);
      await page.locator("#bench dl").first().waitFor({ timeout: 15000 });
      const box = page.locator("#do-prediction");
      await box.getByRole("button", { name: "Set up the bench" }).click();
      await box.locator('[data-way="up"]:enabled').click({ timeout: 8000 });
      await box.locator("[data-after]").waitFor({ timeout: 15000 });
      const way = await box.locator("button.border-good").getAttribute("data-way");
      console.log(`${way.padEnd(5)}${slug}: ${(await box.locator("p.text-soft").first().innerText()).replace(/\s+/g, " ")}`);
    } catch (e) {
      bad++;
      console.log(`BAD  ${slug}: ${String(e).split("\n")[0]}`);
    }
    await page.context().close();
  }
}));
await browser.close();
console.log(`${bad} with problems`);
process.exit(bad ? 1 : 0);
