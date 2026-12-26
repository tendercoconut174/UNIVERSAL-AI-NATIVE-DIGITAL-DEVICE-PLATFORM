export const WHO = { asha: "Asha, the owner", ben: "Ben, in the group", cara: "Cara, anybody else" } as const;
export type Who = keyof typeof WHO;
export const WANT = { r: "read", w: "change", x: "run" } as const;
export type Want = keyof typeof WANT;

/** 640 → rw-r----- */
export const letters = (mode: number): string => [...Array(9).keys()].map((i) => ((mode >> (8 - i)) & 1 ? "rwxrwxrwx"[i] : "-")).join("");
export const octal = (mode: number): string => mode.toString(8).padStart(3, "0");
/** The first class that fits decides alone. An owner without a right does not get it from the group. */
export const may = (mode: number, who: Who, want: Want): boolean => Boolean((mode >> ({ asha: 6, ben: 3, cara: 0 }[who] + { r: 2, w: 1, x: 0 }[want])) & 1);
/** What a new file gets: everything a program asked for, minus the bits of the mask. */
export const created = (asked: number, umask: number): number => asked & ~umask;
