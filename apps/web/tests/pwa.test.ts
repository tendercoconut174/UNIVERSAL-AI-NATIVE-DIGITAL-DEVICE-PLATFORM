import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import manifest from "../src/app/manifest.ts";

const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

test("the service worker never caches identity or tutor traffic", () => {
  for (const path of ["/api/", "/admin", "/account"]) assert.ok(sw.includes(`"${path}"`), path);
  assert.match(sw, /request\.method !== "GET"/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
});

test("pages are network-first with an offline fallback; assets cache-first", () => {
  assert.match(sw, /request\.mode === "navigate"/);
  assert.match(sw, /caches\.match\("\/offline"\)/);
  assert.match(sw, /_next\/static/);
  assert.match(sw, /VERSION = "nudge-v\d+"/);
});

test("manifest is installable with text-only icons", () => {
  const m = manifest();
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "/");
  assert.ok(m.icons?.every((i) => i.type === "image/svg+xml"));
});
