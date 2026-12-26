import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

const FILES = ["tensor", "transformer", "texts", "jepa", "robot", "research", "ml"];
/** The maths library cut into its exported functions, so that lessons can show the very code the labs run. */
export function GET() {
  const blocks = FILES.flatMap((f) => readFileSync(join(process.cwd(), `src/lib/${f}.ts`), "utf8").split(/\n(?=(?:\/\*\*[^\n]*(?:\n \*[^\n]*)*\n)?export (?:function|const|class) )/));
  const found = blocks.flatMap((b) => {
    const name = /^export (?:function|const|class) (\w+)/m.exec(b)?.[1];
    return name ? [[name, b.split(/\n\/\* -{3}|\nexport (?:type|interface)/)[0].trim()]] : [];
  });
  return Response.json(Object.fromEntries(found));
}
