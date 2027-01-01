/**
 * Derive a manifest for every bench from the bench source, and write the
 * checked-in copies next to each domain's labs.
 *
 *   node scripts/bench-manifests.mjs          rewrite the manifests
 *   node scripts/bench-manifests.mjs --check  fail if they have drifted
 *
 * What is derived, per bench: its registry slug, component and module; the
 * param bag from its `useParams` defaults, enriched with the label, bounds
 * and options of the Slider/Choice/Toggle that owns each param; the readout
 * labels it shows; and whether it can show its code. Anything the script
 * cannot derive is an error, not a silent omission: teach it the new shape
 * or declare the bench exempt below with a reason.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const web = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, web), "utf8");
const DOMAINS = ["ai", "networking", "linux"];

/** Benches whose manifest cannot be derived, with the reason. Empty is best. */
const EXEMPT = {};

const parse = (path) =>
  ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
const walk = (node, fn) => { fn(node); node.forEachChild((child) => walk(child, fn)); };
const fail = (where, problem) => { throw new Error(`${where}: ${problem}`); };

/** Top-level `const NAME = ...` declarations of a file, by name. */
function constants(sf) {
  const out = new Map();
  for (const stmt of sf.statements)
    if (ts.isVariableStatement(stmt))
      for (const decl of stmt.declarationList.declarations)
        if (ts.isIdentifier(decl.name) && decl.initializer) out.set(decl.name.text, decl.initializer);
  return out;
}

/** A literal scalar, resolving `as` casts, unary minus, const references,
 *  `CONST[index]` into a literal array, and arithmetic on literals. */
function scalar(node, consts, where) {
  if (!node) fail(where, "missing value");
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return scalar(node.expression, consts, where);
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
    const v = scalar(node.operand, consts, where);
    if (typeof v === "number") return -v;
  }
  if (ts.isBinaryExpression(node)) {
    const a = scalar(node.left, consts, where), b = scalar(node.right, consts, where);
    if (typeof a === "number" && typeof b === "number") {
      if (node.operatorToken.kind === ts.SyntaxKind.PlusToken) return a + b;
      if (node.operatorToken.kind === ts.SyntaxKind.MinusToken) return a - b;
      if (node.operatorToken.kind === ts.SyntaxKind.AsteriskToken) return a * b;
      if (node.operatorToken.kind === ts.SyntaxKind.SlashToken) return a / b;
      if (node.operatorToken.kind === ts.SyntaxKind.AsteriskAsteriskToken) return a ** b;
    }
  }
  if (ts.isIdentifier(node) && consts.has(node.text)) return scalar(consts.get(node.text), consts, where);
  if (ts.isElementAccessExpression(node) && ts.isIdentifier(node.expression) && consts.has(node.expression.text)) {
    const arr = consts.get(node.expression.text);
    const index = scalar(node.argumentExpression, consts, where);
    if (ts.isArrayLiteralExpression(arr) && typeof index === "number") return scalar(arr.elements[index], consts, where);
  }
  if (ts.isParenthesizedExpression(node)) return scalar(node.expression, consts, where);
  if (ts.isPropertyAccessExpression(node) && node.name.text === "length" && ts.isIdentifier(node.expression) && consts.has(node.expression.text)) {
    const arr = consts.get(node.expression.text);
    if (ts.isArrayLiteralExpression(arr)) return arr.elements.length;
    if (ts.isStringLiteral(arr)) return arr.text.length;
  }
  if (ts.isCallExpression(node) && /^Math\.(min|max|floor|ceil|round|abs|log2|log10|sqrt)$/.test(node.expression.getText())) {
    const args = node.arguments.map((a) => scalar(a, consts, where));
    if (args.every((a) => typeof a === "number")) return Math[node.expression.name.text](...args);
  }
  fail(where, `cannot derive a literal from "${node.getText().slice(0, 60)}"`);
}

/** Every literal a bound expression can take: both arms of a conditional. */
function scalarAll(node, consts, where) {
  if (ts.isConditionalExpression(node)) return [...scalarAll(node.whenTrue, consts, where), ...scalarAll(node.whenFalse, consts, where)];
  if (ts.isIdentifier(node) && consts.has(node.text) && ts.isConditionalExpression(consts.get(node.text)))
    return scalarAll(consts.get(node.text), consts, where);
  return [scalar(node, consts, where)];
}

/** The param defaults of one `useParams(...)` call, as [key, value] pairs. */
function defaultsOf(call, consts, where) {
  const arg = call.arguments[0];
  if (!arg) fail(where, "useParams with no defaults");
  // useParams(START_X) where START_X = Object.fromEntries(X0.flat().map((v, i) => [`x${i}`, v]))
  if (ts.isIdentifier(arg) && consts.has(arg.text)) {
    const init = consts.get(arg.text);
    const text = init.getText();
    const from = /Object\.fromEntries\((\w+)\.flat\(\)\.map\(\(v, i\) => \[`(\w+)\$\{i\}`, v\]\)\)/.exec(text);
    if (from && consts.has(from[1])) {
      const rows = consts.get(from[1]);
      if (ts.isArrayLiteralExpression(rows)) {
        const flat = rows.elements.flatMap((row) => ts.isArrayLiteralExpression(row) ? row.elements : fail(where, `${from[1]} is not rows of literals`));
        return flat.map((el, i) => [`${from[2]}${i}`, scalar(el, consts, where)]);
      }
    }
    if (ts.isObjectLiteralExpression(init)) return defaultsOf({ arguments: [init] }, consts, where);
    fail(where, `cannot derive defaults from ${arg.text}`);
  }
  if (!ts.isObjectLiteralExpression(arg)) fail(where, `useParams defaults are not an object literal: "${arg.getText().slice(0, 60)}"`);
  const out = [];
  for (const prop of arg.properties) {
    if (ts.isSpreadAssignment(prop)) {
      const spread = ts.isIdentifier(prop.expression) ? consts.get(prop.expression.text) : prop.expression;
      if (!spread || !ts.isObjectLiteralExpression(spread)) fail(where, `cannot derive spread "...${prop.expression.getText()}"`);
      out.push(...defaultsOf({ arguments: [spread] }, consts, where));
    } else if (ts.isPropertyAssignment(prop)) {
      out.push([prop.name.getText().replace(/^"|"$/g, ""), scalar(prop.initializer, consts, where)]);
    } else if (ts.isShorthandPropertyAssignment(prop)) {
      out.push([prop.name.text, scalar(prop.name, consts, where)]);
    } else {
      fail(where, `cannot derive default "${prop.getText().slice(0, 60)}"`);
    }
  }
  return out;
}

/** Options of a Choice control: literal pairs, or the keys of a const record. */
function optionsOf(node, consts, where) {
  if (!node) return undefined;
  const expr = ts.isJsxExpression(node) ? node.expression : node;
  if (!expr) return undefined;
  if (ts.isArrayLiteralExpression(expr)) {
    const values = [];
    for (const el of expr.elements) {
      if (ts.isArrayLiteralExpression(el) && el.elements.length) values.push(String(scalar(el.elements[0], consts, where)));
      else if (ts.isStringLiteral(el)) values.push(el.text);
      else return undefined;
    }
    return values;
  }
  const entries = /Object\.(?:entries|keys)\((\w+)\)/.exec(expr.getText());
  if (entries && consts.has(entries[1])) {
    const record = consts.get(entries[1]);
    if (ts.isObjectLiteralExpression(record)) return record.properties.map((p) => p.name.getText().replace(/^"|"$/g, ""));
    if (ts.isArrayLiteralExpression(record)) return record.elements.map((el) => String(scalar(el, consts, where)));
  }
  return undefined;
}

const attr = (node, name) => node.attributes.properties.find((a) => ts.isJsxAttribute(a) && a.name.text === name);
const attrText = (node, name) => {
  const a = attr(node, name);
  if (!a?.initializer) return undefined;
  return ts.isStringLiteral(a.initializer) ? a.initializer.text : undefined;
};
const attrExpr = (node, name) => {
  const a = attr(node, name);
  return a?.initializer && ts.isJsxExpression(a.initializer) ? a.initializer.expression : undefined;
};

/** Which param a control owns: `value={p.key}`, `on={p.key}`, or the key its
 *  onChange sets. */
function ownedKey(node) {
  for (const name of ["value", "on"]) {
    const expr = attrExpr(node, name);
    if (expr && ts.isPropertyAccessExpression(expr)) return expr.name.text;
  }
  const change = attrExpr(node, "onChange");
  let key;
  if (change) walk(change, (n) => {
    if (!key && ts.isCallExpression(n) && /^(set|setX)$/.test(n.expression.getText()) && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0])) {
      const first = n.arguments[0].properties.find((p) => p.name);
      if (first) key = first.name.getText().replace(/^"|"$/g, "");
    }
  });
  return key;
}

/** Readout labels shown by a bench. Literal labels are recorded as they
 *  stand; a label built from settings becomes a pattern with "*" for the
 *  changing part, unless it is mapped over a const list whose names are
 *  known, in which case every concrete label is recorded. */
function readoutsOf(component, consts, where) {
  const labels = [];
  const add = (label) => { if (label && !labels.includes(label)) labels.push(label); };
  // Local const lists in the component, alongside the file-level ones.
  const local = new Map(consts);
  walk(component, (node) => {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isIdentifier(node.name)) {
      let init = node.initializer;
      if (ts.isAsExpression(init)) init = init.expression;
      if (ts.isArrayLiteralExpression(init)) local.set(node.name.text, init);
    }
  });
  const namesOf = (listName) => {
    const list = local.get(listName);
    if (!list || !ts.isArrayLiteralExpression(list)) return undefined;
    const names = [];
    for (const row of list.elements) {
      if (ts.isStringLiteral(row)) names.push(row.text);
      else if (ts.isArrayLiteralExpression(row) && ts.isStringLiteral(row.elements[0])) names.push(row.elements[0].text);
      else if (ts.isObjectLiteralExpression(row)) {
        const name = row.properties.find((prop) => prop.name?.getText() === "name" && ts.isPropertyAssignment(prop) && ts.isStringLiteral(prop.initializer));
        if (!name) return undefined;
        names.push(name.initializer.text);
      } else return undefined;
    }
    return names;
  };
  const patternOf = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
    if (ts.isTemplateExpression(node)) {
      // `Operations, ${f.name}` mapped over a known list expands concretely.
      const only = node.templateSpans.length === 1 ? node.templateSpans[0] : undefined;
      if (only && ts.isPropertyAccessExpression(only.expression) && only.expression.name.text === "name") {
        // The list is the one being mapped in the enclosing readout; found by caller via `expanding`.
        if (expanding) return expanding.map((name) => node.head.text + name + only.literal.text);
      }
      return [node.head.text + node.templateSpans.map((s) => "*" + s.literal.text).join("")];
    }
    if (ts.isConditionalExpression(node)) return [...patternOf(node.whenTrue), ...patternOf(node.whenFalse)];
    if (ts.isIdentifier(node) && node.text === "label" && expanding) return expanding;
    return ["*"];
  };
  let expanding;
  walk(component, (node) => {
    if (!ts.isJsxAttribute(node) || node.name.text !== "readout") return;
    const expr = node.initializer && ts.isJsxExpression(node.initializer) ? node.initializer.expression : undefined;
    if (!expr) fail(where, "readout without an expression");
    const mapped = /(\w+)\.(?:map|flatMap)\(/.exec(expr.getText());
    expanding = mapped ? namesOf(mapped[1]) : undefined;
    let found = false;
    walk(expr, (n) => {
      if (ts.isPropertyAssignment(n) && n.name.getText() === "label") {
        for (const label of patternOf(n.initializer)) add(label);
        found = true;
      }
      if (ts.isShorthandPropertyAssignment(n) && n.name.text === "label" && expanding) {
        for (const label of expanding) add(label);
        found = true;
      }
    });
    expanding = undefined;
    if (!found) fail(where, `cannot derive readout labels from "${expr.getText().slice(0, 60)}"`);
  });
  return labels;
}

/** The registry of a domain: slug -> { component, module }, and its Hero. */
export function registryOf(domain) {
  const sf = parse(`src/domains/${domain}/labs/index.tsx`);
  const loaders = new Map();
  walk(sf, (node) => {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isArrowFunction(node.initializer)) {
      const m = /import\("\.\/([\w-]+)"\)/.exec(node.initializer.getText());
      if (m) loaders.set(node.name.getText(), m[1]);
    }
  });
  const registry = {};
  let hero;
  walk(sf, (node) => {
    if (!ts.isVariableDeclaration(node) || !node.initializer) return;
    const name = node.name.getText();
    if (name === "Hero") {
      const m = /from\((\w+),\s*"(\w+)"\)/.exec(node.initializer.getText());
      if (m) hero = { component: m[2], module: loaders.get(m[1]) };
    }
    if (name === "LABS" && ts.isObjectLiteralExpression(node.initializer))
      for (const prop of node.initializer.properties) {
        const slug = prop.name.getText().replace(/^"|"$/g, "");
        const text = prop.initializer.getText();
        const named = /from\((\w+),\s*"(\w+)"\)/.exec(text);
        const inline = /from\(\(\) => import\("\.\/([\w-]+)"\),\s*"(\w+)"\)/.exec(text);
        if (named) registry[slug] = { component: named[2], module: loaders.get(named[1]) };
        else if (inline) registry[slug] = { component: inline[2], module: inline[1] };
        else fail(`${domain}/${slug}`, `registry entry is not a from() loader: "${text.slice(0, 60)}"`);
      }
  });
  return { registry, hero };
}

/** Slugs whose bench can show its code, from the domain's with-code list. */
function withCodeOf(domain) {
  try {
    const sf = parse(`src/domains/${domain}/with-code.ts`);
    const slugs = new Set();
    walk(sf, (node) => { if (ts.isStringLiteral(node)) slugs.add(node.text); });
    return slugs;
  } catch {
    return new Set();
  }
}

/** Derive every manifest of a domain. Throws on anything it cannot derive. */
export function manifestsOf(domain) {
  const { registry } = registryOf(domain);
  const withCode = withCodeOf(domain);
  const files = new Map();
  const manifests = {};
  for (const [slug, { component, module }] of Object.entries(registry)) {
    if (EXEMPT[`${domain}/${slug}`]) continue;
    const where = `${domain}/${slug} (${component} in ${module}.tsx)`;
    if (!files.has(module)) files.set(module, parse(`src/domains/${domain}/labs/${module}.tsx`));
    const sf = files.get(module);
    const consts = constants(sf);
    let body;
    walk(sf, (node) => {
      if (ts.isFunctionDeclaration(node) && node.name?.text === component) body = node;
      if (ts.isVariableDeclaration(node) && node.name.getText() === component) body = node.initializer;
    });
    if (!body) fail(where, "component not found in its module");

    const params = new Map();
    let transport = false;
    const local = new Map(consts);
    walk(body, (node) => {
      if (ts.isVariableDeclaration(node) && node.initializer && ts.isIdentifier(node.name) && !local.has(node.name.text))
        local.set(node.name.text, node.initializer);
    });
    walk(body, (node) => {
      if (ts.isCallExpression(node) && node.expression.getText() === "useParams")
        for (const [key, value] of defaultsOf(node, consts, where)) {
          const kind = typeof value;
          if (!["number", "string", "boolean"].includes(kind)) fail(where, `default of "${key}" is a ${kind}`);
          if (params.has(key) && params.get(key).default !== value) fail(where, `"${key}" has two different defaults`);
          params.set(key, { key, kind, default: value });
        }
      if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
        const tag = node.tagName.getText();
        if (tag === "Transport") transport = true;
        if (!["Slider", "Choice", "Toggle"].includes(tag)) return;
        const key = ownedKey(node);
        const param = key && params.get(key);
        if (!param) return; // a control over derived state, not the param bag
        const label = attrText(node, "label");
        if (label && !param.label) param.label = label;
        // Bounds and options describe the param only when the control is
        // bound straight to it. An index slider (value={NS.indexOf(p.n)},
        // onChange sets n: NS[i]) has bounds for the index, not for n.
        const bound = attrExpr(node, tag === "Toggle" ? "on" : "value");
        const direct = bound && ts.isPropertyAccessExpression(bound) && bound.name.text === key;
        if (!direct) return;
        if (tag === "Slider") {
          const min = attrExpr(node, "min"), max = attrExpr(node, "max"), step = attrExpr(node, "step");
          // A bound computed from data (FULL.merges.length) is left undeclared
          // rather than guessed: the param is still in the manifest, its
          // range simply is not checked.
          try { if (min) param.min = Math.min(param.min ?? Infinity, ...scalarAll(min, local, where)); } catch { /* undeclared */ }
          try { if (max) param.max = Math.max(param.max ?? -Infinity, ...scalarAll(max, local, where)); } catch { /* undeclared */ }
          try { if (step && param.step === undefined) param.step = scalar(step, local, where); } catch { /* undeclared */ }
        }
        if (tag === "Choice") {
          const options = optionsOf(attr(node, "options")?.initializer, local, where);
          if (options) param.options = [...new Set([...(param.options ?? []), ...options])];
        }
      }
    });
    if (!params.size) fail(where, "no useParams defaults found");

    const readouts = readoutsOf(body, consts, where).map((label) => ({ id: label, label }));
    const code = withCode.has(slug);
    const actions = ["set", "reset", ...(readouts.length ? ["keep-run"] : []), ...(code ? ["show-code"] : []), ...(transport ? ["transport"] : [])];
    manifests[slug] = { version: 1, domain, slug, component, module, params: [...params.values()], readouts, actions, code };
  }
  return manifests;
}

const render = (domain, manifests) =>
  `// Generated by scripts/bench-manifests.mjs from the bench source. Do not edit:\n` +
  `// change the bench, then run the script. Tests fail if this copy drifts.\n` +
  `import type { BenchManifest } from "@/labs/kit/manifest";\n\n` +
  `/** Every bench of ${domain}, by registry slug. Loaded only when a kept run\n` +
  ` *  is restored, and by tests; never part of a lesson's first download. */\n` +
  `export const MANIFESTS: Record<string, BenchManifest> = {\n` +
  Object.values(manifests).map((m) => `  ${JSON.stringify(m.slug)}: ${JSON.stringify(m)},`).join("\n") +
  `\n};\n`;

/**
 * A param's range is its slider bounds widened by every value the authored
 * content sets it to. Challenge solutions deliberately go past the slider
 * (a learning rate that explodes, a forest of a thousand trees); those are
 * real bench states a kept run may hold and a tutor may set, so the
 * manifest range must include them or restoring would clamp them away.
 */
async function widenWithAuthored(all) {
  const { DOMAINS: domains } = await import(new URL("src/domains/index.ts", web));
  for (const domain of domains) {
    const manifests = all[domain.id];
    const widen = (slug, params) => {
      const manifest = manifests[slug];
      if (!manifest || !params) return;
      for (const [key, value] of Object.entries(params)) {
        const param = manifest.params.find((p) => p.key === key);
        if (!param || param.kind !== "number" || typeof value !== "number") continue;
        if (param.min !== undefined) param.min = Math.min(param.min, value);
        if (param.max !== undefined) param.max = Math.max(param.max, value);
      }
    };
    for (const course of domain.courses)
      for (const lesson of course.lessons)
        for (const experiment of lesson.experiments) widen(lesson.slug, experiment.set);
    for (const lab of domain.labs)
      for (const experiment of lab.experiments) widen(lab.key ?? `lab-${lab.slug}`, experiment.set);
    for (const [slug, prediction] of Object.entries(domain.exercises.predictions)) {
      widen(slug, prediction.start);
      widen(slug, prediction.change);
    }
    for (const challenge of domain.challenges) {
      widen(challenge.slug, challenge.start);
      widen(challenge.slug, challenge.solution);
    }
  }
  return all;
}

export async function generate() {
  return widenWithAuthored(Object.fromEntries(DOMAINS.map((domain) => [domain, manifestsOf(domain)])));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  let drifted = false;
  for (const [domain, manifests] of Object.entries(await generate())) {
    const path = `src/domains/${domain}/labs/manifests.ts`;
    const next = render(domain, manifests);
    let current = "";
    try { current = read(path); } catch { /* not written yet */ }
    if (current === next) { console.log(`${domain}: ${Object.keys(manifests).length} manifests, up to date`); continue; }
    if (check) { console.error(`${domain}: manifests have drifted; run node scripts/bench-manifests.mjs`); drifted = true; }
    else { writeFileSync(new URL(path, web), next); console.log(`${domain}: wrote ${Object.keys(manifests).length} manifests (${next.length} bytes)`); }
  }
  if (drifted) process.exit(1);
}
