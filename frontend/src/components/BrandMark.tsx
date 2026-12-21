/**
 * The CareerTrack mark: the stage line bent into a C, ending on a marigold dot at the opening.
 * `white` is for pine areas. `draw` draws it once as the page opens (landing only).
 */
export default function BrandMark({ tone = "pine", draw = false, className = "h-9 w-9" }: { tone?: "pine" | "white"; draw?: boolean; className?: string }) {
  const ink = tone === "pine" ? "#ffffff" : "#15382c";
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`app-brand-mark shrink-0 ${className}`} data-draw={draw || undefined}>
      <rect width="32" height="32" rx="9" fill={tone === "pine" ? "#15382c" : "#ffffff"} />
      <path d="M22 10A8.5 8.5 0 1 0 22 22" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" pathLength={1} />
      <circle cx="22" cy="10" r="2.75" fill={ink} />
      <circle cx="7.5" cy="16" r="2.75" fill={ink} />
      <circle cx="22" cy="22" r="3.25" fill="#f3c95b" stroke={tone === "white" ? "#15382c" : undefined} strokeWidth={tone === "white" ? 1.5 : undefined} />
    </svg>
  );
}
