import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { DOMAINS, world } from "@/domains";
import type { World } from "@/domains/compile";
import type { Atlas } from "@/components/guide";
import type { Spot } from "@/labs/kit/params";
import { trailOf } from "@/domains/compile";
import { sharing } from "@/lib/site";

/** Shared by all pages below /[domain]. */
export type In<T extends object = object> = { params: Promise<{ domain: string } & T> };
export const eachDomain = () => DOMAINS.map((d) => ({ domain: d.id }));
export async function worldOf(p: In): Promise<World> {
  const w = world((await p.params).domain);
  return w ?? notFound();
}
/** The title and description of a page below a domain, with the name of its domain and its own address. */
export const about = (page: string, title: string, description: (w: World) => string) => async (p: In): Promise<Metadata> => {
  const w = await worldOf(p);
  return sharing(`${title} · ${w.domain.short}`, description(w), `/${w.domain.id}/${page}`);
};
export const atlas = ({ domain: { id, title }, places, paths, outside }: World): Atlas => ({ domain: { id, title }, places, outside, paths: paths.map((x) => ({ id: x.id, title: x.title, goals: x.goals })) });
/** A bench on a page of `w`. The bench may belong to another domain. */
export const spotOf = (w: World, e: { key: string; owner: World["domain"] }, name: string): Spot => ({ slug: e.key, trail: trailOf(w.domain, e), domain: e.owner.id, name, code: !!e.owner.withCode?.includes(name) });
