import { atlas, eachDomain, worldOf, type In } from "../../of";

export const dynamic = "force-static";
export const generateStaticParams = eachDomain;
/** The map of one domain, for pages outside it that show how far somebody has come. */
export const GET = async (_: Request, p: In) => Response.json(atlas(await worldOf(p)));
