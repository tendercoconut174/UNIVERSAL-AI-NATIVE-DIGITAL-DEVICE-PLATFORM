import type { Idea, Lesson, Table } from "@/domains/types";
import { cn } from "@/lib/utils";
import { Diagram } from "./diagram";
import { Paragraphs, Rich } from "./text";

/** A table that scrolls by itself when it is wider than the screen. */
export function Sheet({ head, rows }: Table) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={head.join(", ")}>
      <table className="w-full border-b text-left max-sm:text-[0.94rem]">
        <thead><tr>{head.map((h) => <th key={h} scope="col" className="py-2 pr-3 align-bottom last:pr-0 sm:pr-4 text-sm font-semibold text-soft"><Rich>{h}</Rich></th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t">{r.map((c, j) => <td key={j} className={cn("py-2.5 pr-3 align-top last:pr-0 sm:pr-4", c.length < 14 ? "whitespace-nowrap" : r.length > 4 && "min-w-28")}><Rich>{c}</Rich></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** The first step of a lesson: what it is, what it is for, an example with numbers, the words, and only then a comparison. */
export function LessonIdea({ lesson: l, idea }: { lesson: Lesson; idea: Idea }) {
  return (
    <>
      <Part title="What it is"><div className="prose-lesson"><Paragraphs items={[idea.what]} /></div></Part>
      <Part title="What problem it solves"><div className="prose-lesson"><Paragraphs items={[idea.problem]} /></div></Part>
      <Part title="A small example">
        <div className="prose-lesson"><Paragraphs items={[idea.example.say]} /></div>
        <div className="my-4"><Sheet {...idea.example.table} /></div>
        <div className="prose-lesson"><Paragraphs items={[idea.example.then]} /></div>
      </Part>
      <Part title="In a picture"><div className="space-y-6">{l.picture.map((x, i) => <figure key={i}><Diagram d={x.d} /><figcaption className="prose-lesson mt-3"><Rich>{x.say}</Rich></figcaption></figure>)}</div></Part>
      <Part title="Words you need"><dl className="space-y-2.5">{idea.words.map((w) => <div key={w.term} className="prose-lesson"><dt className="inline font-bold">{w.term}: </dt><dd className="inline"><Rich>{w.means}</Rich></dd></div>)}</dl></Part>
      <Part title="Think of it like this"><div className="prose-lesson"><Paragraphs items={l.intuition} /></div></Part>
    </>
  );
}

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => <section><h2 className="mb-2 text-2xl font-bold tracking-tight">{title}</h2>{children}</section>;
