/** Screen colours a phone twin can show, with readable text colours. */
export const PHONE_COLORS: Record<string, { bg: string; fg: string }> = {
  black: { bg: "#0b0b0f", fg: "#f4f4f5" },
  white: { bg: "#ffffff", fg: "#111827" },
  red: { bg: "#dc2626", fg: "#ffffff" },
  green: { bg: "#16a34a", fg: "#ffffff" },
  blue: { bg: "#2563eb", fg: "#ffffff" },
  yellow: { bg: "#facc15", fg: "#111827" },
  purple: { bg: "#9333ea", fg: "#ffffff" },
  orange: { bg: "#f97316", fg: "#ffffff" },
};

export function phoneColor(name: unknown) {
  return PHONE_COLORS[String(name)] ?? PHONE_COLORS.black;
}
