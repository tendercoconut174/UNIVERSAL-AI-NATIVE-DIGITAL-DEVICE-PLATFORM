/**
 * Takes the small pictures on the labs page from the labs themselves.
 * Run it after adding or changing a lab, with the site running and Playwright available:
 *   node scripts/lab-pictures.mjs http://localhost:3000 [slug ...]
 */
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";

const { chromium } = createRequire(import.meta.url)("playwright");
const [site = "http://localhost:3000", ...only] = process.argv.slice(2);
const out = new URL("../public/labs/", import.meta.url);
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1000, height: 1400 }, colorScheme: "light" });
const first = await context.newPage();
await first.goto(`${site}/labs`);
const slugs = only.length ? only : await first.$$eval("a[href$='#bench']", (links) => links.map((a) => a.getAttribute("href").split("/")[2].split("#")[0]));

async function worker() {
  const page = await context.newPage();
  for (let slug = slugs.shift(); slug; slug = slugs.shift()) {
    await page.goto(`${site}/${slug.startsWith("lab-") ? `labs/${slug.slice(4)}` : `learn/${slug}`}`);
    await page.locator("#bench input, #bench button, #bench fieldset").first().waitFor();
    // Labs that learn over time look better once they have begun.
    const play = page.locator("#bench button:has(.lucide-play)");
    if (await play.count()) { await play.first().click(); await page.waitForTimeout(slug.startsWith("lab-") ? 6000 : 2500); }
    const box = await page.locator("#bench").boundingBox();
    const intro = await page.locator("#bench > p").first().boundingBox();
    const top = intro.y + intro.height + 14;
    const width = box.width - 24;
    const png = await page.screenshot({ clip: { x: box.x + 12, y: top, width, height: (width * 9) / 14 } });
    const webp = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: 560, height: 360 });
      const g = canvas.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, 560, 360);
      return canvas.toDataURL("image/webp", 0.82).split(",")[1];
    }, png.toString("base64"));
    await writeFile(new URL(`${slug}.webp`, out), Buffer.from(webp, "base64"));
  }
}
await Promise.all([worker(), worker(), worker()]);
await browser.close();
