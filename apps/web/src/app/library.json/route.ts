import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

/** The maths library cut into its exported functions, so that lessons can show the very code the labs run. */
export function GET() {
  const source = readFileSync(join(process.cwd(), "src/lib/ml.ts"), "utf8");
  const blocks = source.split(/\n(?=(?:\/\*\*[^\n]*(?:\n \*[^\n]*)*\n)?export (?:function|const) )/);
  const found = blocks.flatMap((b) => {
    const name = /^export (?:function|const) (\w+)/m.exec(b)?.[1];
    return name ? [[name, b.split(/\n\/\* -{3}|\nexport (?:type|interface)/)[0].trim()]] : [];
  });
  return Response.json(Object.fromEntries(found));
}
