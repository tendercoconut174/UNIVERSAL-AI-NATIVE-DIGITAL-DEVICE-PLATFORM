import katex from "katex";

/** Maths is typeset while the page is built, so no maths library reaches the browser. */
export function Tex({ children, block }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { displayMode: block, throwOnError: true, strict: "ignore" });
  return block ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/** **bold**, `code` and $maths$ inside a sentence. */
export function Rich({ children }: { children: string }) {
  return children.split(/(\*\*[^*]+\*\*|`[^`]+`|\$[^$]+\$)/g).map((s, i) =>
    s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong>
    : s.startsWith("`") ? <code key={i} className="inline-code">{s.slice(1, -1)}</code>
    : s.startsWith("$") && s.length > 1 ? <Tex key={i}>{s.slice(1, -1)}</Tex>
    : s,
  );
}
export const Paragraphs = ({ items }: { items: string[] }) => items.map((p, i) => <p key={i}><Rich>{p}</Rich></p>);
