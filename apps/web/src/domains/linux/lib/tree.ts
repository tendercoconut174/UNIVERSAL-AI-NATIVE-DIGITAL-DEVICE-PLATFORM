/** Names, numbers and contents: what a file system keeps apart. */
export interface Tree { names: Record<string, { inode: number } | { path: string }>; inodes: Record<number, { text: string; kb: number; names: number; open: boolean }> }
export type Link = "copy" | "hard" | "soft";
export type Deed = "nothing" | "edit" | "delete" | "rename" | "replace";

const drop = (t: Tree, name: string) => { const n = t.names[name]; delete t.names[name]; if (n && "inode" in n && --t.inodes[n.inode].names === 0 && !t.inodes[n.inode].open) delete t.inodes[n.inode]; };
/** A second name or a copy is made of report.txt, and then something happens to the original. */
export function world(link: Link, deed: Deed, open: boolean): Tree {
  const t: Tree = { names: { "report.txt": { inode: 812 } }, inodes: { 812: { text: "draft 1", kb: 40, names: 1, open } } };
  if (link === "copy") { t.names["latest.txt"] = { inode: 815 }; t.inodes[815] = { text: "draft 1", kb: 40, names: 1, open: false }; }
  if (link === "hard") { t.names["latest.txt"] = { inode: 812 }; t.inodes[812].names++; }
  if (link === "soft") t.names["latest.txt"] = { path: "report.txt" };
  if (deed === "edit") t.inodes[812].text = "draft 2";
  if (deed === "delete") drop(t, "report.txt");
  if (deed === "rename") { t.names["old.txt"] = t.names["report.txt"]; delete t.names["report.txt"]; }
  // Many programs save like this: write a new file, then give it the old name.
  if (deed === "replace") { drop(t, "report.txt"); t.names["report.txt"] = { inode: 820 }; t.inodes[820] = { text: "draft 2", kb: 40, names: 1, open: false }; }
  return t;
}
/** Follows a name to its content. A symbolic link is only a path, which may lead nowhere. */
export function read(t: Tree, name: string): string | null {
  const n = t.names[name];
  return !n ? null : "inode" in n ? t.inodes[n.inode].text : read(t, n.path);
}
export const used = (t: Tree): number => Object.values(t.inodes).reduce((s, x) => s + x.kb, 0);
/** What a path means, seen from a folder. */
export function resolve(from: string, path: string, home = "/home/asha"): string {
  const full = path.startsWith("/") ? path : path === "~" || path.startsWith("~/") ? home + path.slice(1) : `${from}/${path}`;
  const out: string[] = [];
  for (const part of full.split("/")) { if (part === "..") out.pop(); else if (part && part !== ".") out.push(part); }
  return `/${out.join("/")}`;
}
