import { clamp, range, type Mat } from "@/domains/ai/lib/ml";

/** Small pictures, 28 by 28 as in the classic handwriting data set, drawn with a soft brush. */
export const N = 28;
export const blank = (): Mat => range(N).map(() => range(N).map(() => 0));
export const stroke = (img: Mat, pts: [number, number][]) => {
  for (let s = 1; s < pts.length; s++) for (let t = 0; t <= 40; t++) {
    const [x, y] = [0, 1].map((k) => pts[s - 1][k] + ((pts[s][k] - pts[s - 1][k]) * t) / 40);
    dab(img, x, y);
  }
  return img;
};
/** One touch of the brush. */
export function dab(img: Mat, x: number, y: number) {
  for (let i = Math.floor(y) - 2; i <= y + 2; i++) for (let j = Math.floor(x) - 2; j <= x + 2; j++)
    if (img[i]?.[j] !== undefined) img[i][j] = Math.max(img[i][j], clamp(1.9 - Math.hypot(i - y, j - x), 0, 1));
}
export const PICTURES: Record<string, { name: string; make: () => Mat }> = {
  seven: { name: "7", make: () => stroke(blank(), [[6, 6], [21, 6], [12, 22]]) },
  ring: { name: "Ring", make: () => stroke(blank(), range(25).map((i) => [14 + 8 * Math.cos((i * Math.PI) / 12), 14 + 8 * Math.sin((i * Math.PI) / 12)] as [number, number])) },
  house: { name: "House", make: () => stroke(stroke(blank(), [[6, 13], [14, 5], [22, 13]]), [[8, 13], [8, 23], [20, 23], [20, 13]]) },
  fade: { name: "Fade", make: () => range(N).map(() => range(N).map((_, j) => j / (N - 1))) },
};
