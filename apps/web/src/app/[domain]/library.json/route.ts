import { readFileSync } from "node:fs";
import { join } from "node:path";
import { eachDomain, worldOf, type In } from "../../of";

export const dynamic = "force-static";
export const generateStaticParams = eachDomain;
/** The functions of a domain's library, one by one, so that lessons can show the very code the labs run. */
export async function GET(_: Request, p: In) {
  const { library = [] } = (await worldOf(p)).domain;
  const blocks = library.flatMap((f) => readFileSync(join(/* turbopackIgnore: true */ process.cwd(), f), "utf8").split(/\n(?=(?:\/\*\*[^\n]*(?:\n \*[^\n]*)*\n)?export (?:function|const|class) )/));
  const found = blocks.flatMap((b) => {
    const name = /^export (?:function|const|class) (\w+)/m.exec(b)?.[1];
    return name ? [[name, b.split(/\n\/\* -{3}|\nexport (?:type|interface)/)[0].trim()]] : [];
  });
  return Response.json(Object.fromEntries(found));
}
