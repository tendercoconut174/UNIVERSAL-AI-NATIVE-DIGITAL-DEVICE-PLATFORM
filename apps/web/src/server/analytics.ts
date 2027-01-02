/**
 * Reading the aggregate analytics back for the admin. Every number here
 * is an estimate over consented learners only, carries its sample size,
 * and small cells (under SUPPRESS_BELOW) are suppressed before display —
 * a cell that could single somebody out is shown as suppressed, never
 * as a small exact count.
 */
import { SUPPRESS_BELOW, suppressed, wilson } from "../lib/analytics.ts";
import type { Db } from "./schema.ts";

export interface CountRow { kind: string; domain: string; slug: string; bucket: string; n: number }

export interface ItemStat {
  domain: string; slug: string; item: string;
  attempts: number; /** Difficulty: share right, with Wilson interval. */
  difficulty: { rate: number; low: number; high: number } | null;
  firstTryRate: number | null; hintRate: number | null;
  /** High-band success minus low-band success; a proxy, not IRT. */
  discrimination: number | null;
}
export interface AnalyticsReport {
  days: number; suppressBelow: number;
  funnel: { started: number | null; completed: number | null; mastered: number | null };
  hardestItems: ItemStat[];
  hardestLessons: { domain: string; slug: string; attempts: number; rate: number }[];
  misconceptions: { slug: string; tag: string; n: number }[];
  retention: { gap: string; attempts: number | null; rate: number | null }[];
  placement: { attempts: number | null; rate: number | null };
  aiUse: { bucket: string; n: number }[];
  aiCacheHitRate: number | null;
  suppressedCells: number;
}

const show = (n: number) => (suppressed(n) ? null : n);

/** Pure aggregation over count rows, so synthetic data can test it exactly. */
export function aggregateAnalytics(rows: CountRow[], days = 90): AnalyticsReport {
  let suppressedCells = 0;
  const sum = (kind: string) => rows.filter((r) => r.kind === kind).reduce((a, r) => a + r.n, 0);
  const funnel = {
    started: show(sum("lesson_started")), completed: show(sum("lesson_completed")), mastered: show(sum("lesson_mastered")),
  };
  if ([funnel.started, funnel.completed, funnel.mastered].some((v) => v === null)) suppressedCells++;

  // Items: bucket is `<item>-right|wrong-<band>` for attempts.
  const items = new Map<string, { domain: string; slug: string; item: string; right: number; wrong: number; first: number; hints: number; band: Record<string, { right: number; of: number }> }>();
  const get = (r: CountRow, item: string) => {
    const key = `${r.domain}|${r.slug}|${item}`;
    let it = items.get(key);
    if (!it) { it = { domain: r.domain, slug: r.slug, item, right: 0, wrong: 0, first: 0, hints: 0, band: {} }; items.set(key, it); }
    return it;
  };
  for (const r of rows) {
    if (r.kind === "item_attempt") {
      const m = r.bucket.match(/^(.*)-(right|wrong)-(low|mid|high)$/);
      if (!m) continue;
      const it = get(r, m[1]);
      it[m[2] as "right" | "wrong"] += r.n;
      const b = (it.band[m[3]] ??= { right: 0, of: 0 });
      b.of += r.n; if (m[2] === "right") b.right += r.n;
    } else if (r.kind === "item_first_try") get(r, r.bucket).first += r.n;
    else if (r.kind === "item_hint" && /-\d+$/.test(r.bucket)) get(r, r.bucket).hints += r.n;
  }
  const itemStats: ItemStat[] = [];
  for (const it of items.values()) {
    const attempts = it.right + it.wrong;
    if (suppressed(attempts)) { if (attempts > 0) suppressedCells++; continue; }
    const hi = it.band.high, lo = it.band.low;
    itemStats.push({
      domain: it.domain, slug: it.slug, item: it.item, attempts,
      difficulty: wilson(it.right, attempts),
      firstTryRate: attempts ? it.first / attempts : null,
      hintRate: attempts ? it.hints / attempts : null,
      discrimination: hi && lo && !suppressed(hi.of) && !suppressed(lo.of) ? hi.right / hi.of - lo.right / lo.of : null,
    });
  }
  itemStats.sort((a, b) => (a.difficulty?.rate ?? 1) - (b.difficulty?.rate ?? 1));

  const lessons = new Map<string, { domain: string; slug: string; right: number; of: number }>();
  for (const it of items.values()) {
    const key = `${it.domain}|${it.slug}`;
    const l = lessons.get(key) ?? { domain: it.domain, slug: it.slug, right: 0, of: 0 };
    l.right += it.right; l.of += it.right + it.wrong; lessons.set(key, l);
  }
  const hardestLessons = [...lessons.values()]
    .filter((l) => !suppressed(l.of))
    .map((l) => ({ domain: l.domain, slug: l.slug, attempts: l.of, rate: l.right / l.of }))
    .sort((a, b) => a.rate - b.rate).slice(0, 15);

  const misconceptions = rows.filter((r) => r.kind === "misconception")
    .reduce<{ slug: string; tag: string; n: number }[]>((acc, r) => {
      const old = acc.find((x) => x.slug === r.slug && x.tag === r.bucket);
      if (old) old.n += r.n; else acc.push({ slug: r.slug, tag: r.bucket, n: r.n });
      return acc;
    }, [])
    .filter((m) => { if (suppressed(m.n)) { suppressedCells++; return false; } return true; })
    .sort((a, b) => b.n - a.n).slice(0, 15);

  const gaps = ["1-6d", "7-29d", "30-89d", "90d-plus"];
  const retention = gaps.map((gap) => {
    const attempts = rows.filter((r) => r.kind === "review_attempt" && r.bucket.endsWith(gap)).reduce((a, r) => a + r.n, 0);
    const success = rows.filter((r) => r.kind === "review_success" && r.bucket.endsWith(gap)).reduce((a, r) => a + r.n, 0);
    if (suppressed(attempts)) { if (attempts > 0) suppressedCells++; return { gap, attempts: null, rate: null }; }
    return { gap, attempts, rate: attempts ? success / attempts : null };
  });

  const pAttempts = sum("placement_attempt"), pRight = sum("placement_right");
  const placement = suppressed(pAttempts)
    ? { attempts: null, rate: null }
    : { attempts: pAttempts, rate: pAttempts ? pRight / pAttempts : null };

  const aiUse = rows.filter((r) => r.kind === "ai_use")
    .reduce<{ bucket: string; n: number }[]>((acc, r) => {
      const old = acc.find((x) => x.bucket === r.bucket);
      if (old) old.n += r.n; else acc.push({ bucket: r.bucket, n: r.n });
      return acc;
    }, [])
    .filter((u) => { if (suppressed(u.n)) { suppressedCells++; return false; } return true; })
    .sort((a, b) => b.n - a.n);
  const aiTotal = sum("ai_use");
  const aiHits = rows.filter((r) => r.kind === "ai_use" && /-(memory|redis|semantic)$/.test(r.bucket)).reduce((a, r) => a + r.n, 0);

  return {
    days, suppressBelow: SUPPRESS_BELOW, funnel,
    hardestItems: itemStats.slice(0, 25), hardestLessons, misconceptions, retention, placement,
    aiUse, aiCacheHitRate: suppressed(aiTotal) ? null : aiHits / aiTotal,
    suppressedCells,
  };
}

export async function analyticsReport(db: Db, days = 90): Promise<AnalyticsReport> {
  const { rows } = await db.query<CountRow>(
    `select kind, domain, slug, bucket, sum(n)::int as n from analytics_counts
     where day > current_date - $1 group by kind, domain, slug, bucket`, [days]);
  return aggregateAnalytics(rows, days);
}
