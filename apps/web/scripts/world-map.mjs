/**
 * Writes the outlines behind the admin map to src/components/admin/world.json.
 * Only needed if the outlines should change. The packages are not part of the site:
 *   npm i --prefix /tmp/map world-atlas@2 topojson-client@3 d3-geo@3 i18n-iso-countries@7
 *   node scripts/world-map.mjs /tmp/map
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const from = createRequire(pathToFileURL(resolve(process.argv[2] ?? ".", "package.json")));
const load = async (name) => import(pathToFileURL(from.resolve(name)));
const { geoNaturalEarth1, geoPath } = await load("d3-geo");
const topo = await load("topojson-client");
const feature = topo.feature ?? topo.default.feature;
const iso = from("i18n-iso-countries");

const SIZE = [960, 470];
const shapes = (file) => { const t = from(`world-atlas/${file}.json`); return feature(t, t.objects.countries).features.filter((f) => f.id !== "010"); };
const coarse = shapes("countries-110m"), fine = shapes("countries-50m");
const projection = geoNaturalEarth1().fitSize(SIZE, { type: "FeatureCollection", features: coarse });
const draw = geoPath(projection).digits(1);
const code = (f) => (f.id && iso.numericToAlpha2(f.id)) || "";

const land = coarse.map((f) => [code(f), draw(f)]);
const drawn = new Set(land.map(([c]) => c));
// Countries too small for the coarse outlines get a dot.
const dots = fine.filter((f) => code(f) && !drawn.has(code(f))).map((f) => [code(f), ...geoPath(projection).centroid(f).map((n) => Math.round(n * 10) / 10)]);
writeFileSync("src/components/admin/world.json", JSON.stringify({ size: SIZE, land, dots }));
console.log(land.length, "outlines,", dots.length, "dots");
