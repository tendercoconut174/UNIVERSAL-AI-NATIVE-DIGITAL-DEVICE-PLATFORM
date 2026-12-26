import { MapProvider } from "@/components/guide";
import { atlas, eachDomain, worldOf } from "../of";

export const dynamicParams = false;
export const generateStaticParams = eachDomain;

/** Everything below a domain knows its map and wears its colour. */
export default async function DomainLayout({ params, children }: { params: Promise<{ domain: string }>; children: React.ReactNode }) {
  const w = await worldOf({ params });
  const { accent } = w.domain;
  return (
    <MapProvider atlas={atlas(w)}>
      <style>{`:root:root{--brand:${accent.light}}.dark.dark{--brand:${accent.dark}}`}</style>
      {children}
    </MapProvider>
  );
}
