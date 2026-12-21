import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

type CollapsibleTrayProps = {
  title: string;
  count: number;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  children: ReactNode;
};

/**
 * Interactive editorial tray replacing raw <details> headings so collapsed
 * sections (Closed applications, Past interviews) clearly read as clickable.
 */
export default function CollapsibleTray({
  title,
  count,
  defaultOpen = false,
  onToggle,
  children,
}: CollapsibleTrayProps) {
  return (
    <details className="group" open={defaultOpen} onToggle={(event) => onToggle?.(event.currentTarget.open)}>
      <summary className="app-tray-summary">
        <span className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-full border border-[#c8c0ae] bg-[#f8f6f0] text-[#171614] transition-transform group-open:rotate-90"
          >
            <ChevronRight size={14} />
          </span>
          <span className="font-display text-[1rem] font-semibold text-[#171614]">{title}</span>
          <span className="tabular-nums rounded-full bg-[#ebe6da] px-2.5 py-0.5 text-xs font-semibold text-[#5e5a52]">
            {count}
          </span>
        </span>
        <span className="text-xs font-semibold text-[#1e3369] group-open:hidden">Show</span>
        <span className="hidden text-xs font-semibold text-[#1e3369] group-open:inline">Hide</span>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
