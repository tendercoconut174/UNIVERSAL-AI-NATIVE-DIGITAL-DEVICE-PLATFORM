/** A delivery robot in a small building: a complete agent loop with real perception, memory, planning, action and checking. */
import { range, type Vec } from "./ml.ts";

export const WIDTH = 11;
/** # wall, D locked door, K key, P parcel, S start. */
export const HOUSES: Record<string, string> = {
  rooms: "S..#.....K." + "...#..#...." + "...#..#...." + "......####D" + "####..#...." + "......#...." + "..#...#...." + "..#...#...." + "..#...#..P.",
  open: "S.........." + "...##......" + "...##......" + "......#...." + "......#...." + "..K...#...." + "......####D" + "..##.....#." + "..##.....#P",
  maze: "S.#...#...." + ".##.#.#.##." + "....#......" + ".####.###.#" + "...K#.#...." + "###.#.#.##." + "....#......" + ".##.######D" + ".........#P",
};
export type Part = "look" | "remember" | "plan" | "act" | "check";
export interface Robot { parts: Part[]; planner: "wander" | "straight" | "search"; sight: number; slip: number; phone: boolean }
export interface Turn { did: { part: Part | "phone"; says: string }[]; at: number; thinks: number; known: string; path: number[]; key: boolean; turns: number }

const far = (a: number, b: number) => Math.abs((a % WIDTH) - (b % WIDTH)) + Math.abs(Math.floor(a / WIDTH) - Math.floor(b / WIDTH));
export function next(c: number, size: number): number[] {
  const x = c % WIDTH;
  return [x > 0 ? c - 1 : -1, x < WIDTH - 1 ? c + 1 : -1, c - WIDTH, c + WIDTH].filter((q) => q >= 0 && q < size);
}
export const spot = (c: number) => `column ${(c % WIDTH) + 1}, row ${Math.floor(c / WIDTH) + 1}`;

/** Shortest way over a map as the robot believes it to be. Unknown squares are assumed to be free. */
export function route(map: string, from: number, goal: (c: number) => boolean, key: boolean): number[] | null {
  const came = new Map([[from, -1]]);
  const queue = [from];
  for (let c = queue.shift(); c !== undefined; c = queue.shift()) {
    if (c !== from && goal(c)) {
      const path = [];
      for (let q = c; q !== from; q = came.get(q)!) path.unshift(q);
      return path;
    }
    for (const q of next(c, map.length)) if (!came.has(q) && map[q] !== "#" && (map[q] !== "D" || key)) { came.set(q, c); queue.push(q); }
  }
  return null;
}

/** Runs one delivery and records every turn. It ends at the parcel or when the turns are used up. */
export function deliver(house: string, robot: Robot, r: () => number, limit = 150): { turns: Turn[]; done: boolean; cost: number } {
  const at0 = house.indexOf("S");
  const real = house.replace("S", ".");
  let [at, thinks, key, cost] = [at0, at0, false, 0];
  let view = "?".repeat(real.length);
  let known = view;
  let path: number[] = [];
  let aim = "";
  const turns: Turn[] = [];
  const phone: Turn["did"] = [];
  if (robot.phone) {
    known = real;
    cost = 10;
    phone.push({ part: "phone", says: "Asked the office for the floor plan. It costs 10 turns." });
  }
  const has = (p: Part) => robot.parts.includes(p);
  while (cost < limit) {
    cost++;
    const did = [...(turns.length ? [] : phone)];
    let over = false;
    for (const part of robot.parts) {
      if (part === "look") {
        // What it sees lies around its real place, but it is noted down around the place where it thinks it is.
        const off = thinks - at;
        view = [...real].map(() => "?").join("");
        const seen = range(real.length).filter((c) => Math.max(Math.abs((c % WIDTH) - (at % WIDTH)), Math.abs(Math.floor(c / WIDTH) - Math.floor(at / WIDTH))) <= robot.sight);
        const cells = [...view];
        seen.forEach((c) => { const x = (c % WIDTH) + (thinks % WIDTH) - (at % WIDTH); if (x >= 0 && x < WIDTH && c + off >= 0 && c + off < real.length) cells[c + off] = real[c] === "K" && key ? "." : real[c]; });
        view = cells.join("");
        const things = [["K", "the key"], ["D", "a door"], ["P", "the box"]].filter(([s]) => view.includes(s)).map((q) => q[1]);
        did.push({ part, says: `Sees ${seen.length} squares${things.length ? `, among them ${things.join(" and ")}` : ""}.` });
        if (!has("remember") && !robot.phone) known = view;
      } else if (part === "remember") {
        const before = [...known].filter((c) => c === "?").length;
        known = [...known].map((c, i) => (view[i] === "?" ? c : view[i])).join("");
        const more = before - [...known].filter((c) => c === "?").length;
        did.push({ part, says: more ? `Adds ${more} squares to its map.` : "Nothing new for the map." });
      } else if (part === "plan") {
        const parcel = known.indexOf("P");
        const wish: [string, (c: number) => boolean][] = [
          ["the box", (c) => c === parcel],
          ...(key ? [] : [["the key", (c: number) => known[c] === "K"] as [string, (c: number) => boolean]]),
          ["a place it has not seen", (c) => known[c] === "?"],
        ];
        path = [];
        aim = "";
        if (robot.planner === "search") {
          for (const [name, goal] of wish) { const way = route(known, thinks, goal, key); if (way) { path = way; aim = name; break; } }
        } else if (robot.planner === "straight" && (parcel >= 0 || known.includes("K"))) {
          const goal = !key && known.includes("K") ? known.indexOf("K") : parcel;
          if (goal >= 0) {
            aim = goal === parcel ? "the box" : "the key";
            path = next(thinks, known.length).sort((a, b) => far(a, goal) - far(b, goal)).slice(0, 1);
          }
        }
        did.push({ part, says: aim ? (robot.planner === "search" ? `Wants ${aim}. Shortest way it knows: ${path.length} steps.` : `Heads straight for ${aim}.`) : robot.planner === "wander" ? "Has no plan, wanders." : "Sees no way. Wanders." });
      } else if (part === "act") {
        const free = next(at, real.length);
        const want = path.length ? path[0] : next(thinks, real.length)[Math.floor(r() * next(thinks, real.length).length)];
        const step = want - thinks;
        const slipped = r() < robot.slip;
        const to = slipped ? free[Math.floor(r() * free.length)] : at + step;
        const open = free.includes(to) && real[to] !== "#" && (real[to] !== "D" || key);
        if (open) at = to;
        if (path.length) path = path.slice(1);
        thinks = want;
        let says = !open ? (free.includes(to) && real[to] === "D" ? "The door is locked." : "Bumps into a wall.") : slipped ? "Slips and lands somewhere else." : `Moves to ${spot(at)}.`;
        if (real[at] === "K" && !key) { key = true; known = known.replace("K", "."); says += " Picks up the key."; }
        if (real[at] === "P") { over = true; says += " Has the box."; }
        did.push({ part, says });
      } else {
        const wrong = thinks !== at;
        if (wrong) { path = []; thinks = at; }
        did.push({ part, says: wrong ? "Is not where it meant to be. Corrects its position." : "Is where it meant to be." });
      }
    }
    turns.push({ did, at, thinks, known, path, key, turns: cost });
    if (over) return { turns, done: true, cost };
  }
  return { turns, done: false, cost };
}
export const average = (v: Vec) => v.reduce((a, b) => a + b, 0) / v.length;
