/** A program shown on the bench, cut into fixed text and parts that come from the controls. */
export type Part = { t: string; live: boolean };
export type Params = Record<string, number | string | boolean>;
export type Code = (p: any) => Part[]; // eslint-disable-line @typescript-eslint/no-explicit-any

class Raw { t: string; live: boolean; constructor(t: string, live = true) { this.t = t; this.live = live; } }
/** Insert a piece of code as it is, instead of as a value. */
export const raw = (t: string) => new Raw(t);
/** Insert code that several programs share and that never changes. */
export const fixed = (t: string) => new Raw(t, false);
const literal = (v: unknown) => (v instanceof Raw ? v.t : typeof v === "number" ? String(+v.toPrecision(12)) : JSON.stringify(v));

/** js`const lr = ${p.lr};` keeps track of which parts are live. */
export const js = (text: TemplateStringsArray, ...live: unknown[]): Part[] =>
  text.raw.flatMap((t, i) => [{ t: i ? t : t.trimStart(), live: false }, ...(i < live.length ? [{ t: literal(live[i]), live: !(live[i] instanceof Raw) || (live[i] as Raw).live }] : [])]);
export const plain = (parts: Part[]) => parts.map((x) => x.t).join("");
