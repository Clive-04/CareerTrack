import { focusPage } from "@/lib/focusPage";

/** The line under a page title. While a filter is on it says how many show, and offers the way out. */
export default function FilterCount({ summary, shown, total, active, onClear }: { summary: string; shown: number; total: number; active: boolean; onClear: () => void }) {
  return (
    <>
      <span aria-live="polite">{active ? `${shown} of ${total}` : summary}</span>
      {active && (
        <button type="button" onClick={() => { onClear(); focusPage(); }} className="app-band-link">Show all</button>
      )}
    </>
  );
}
