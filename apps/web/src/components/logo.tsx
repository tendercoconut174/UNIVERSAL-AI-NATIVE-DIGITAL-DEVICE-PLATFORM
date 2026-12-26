/** A slope with a ball a nudge away from the bottom. */
export function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="7" fill="#10231f" />
        <path d="M5 8C9 25 20 28 27 10" fill="none" stroke="#5bb8ff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="10.6" cy="14.6" r="4" fill="#ff9a4d" />
      </svg>
      Nudge
    </span>
  );
}
