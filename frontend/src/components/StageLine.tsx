import type { CSSProperties } from "react";
import { TRACK_STAGES, type ApplicationStatus } from "@/lib/applicationStatus";

/** The six stages with how many applications are in each. Press one to filter, again to clear. */
export default function StageLine({
  counts,
  selected,
  onSelect,
}: {
  counts: Map<ApplicationStatus, number>;
  selected: ApplicationStatus | null;
  onSelect: (stage: ApplicationStatus | null) => void;
}) {
  return (
    <ol className="app-stage-line" aria-label="Filter by stage">
      {TRACK_STAGES.map((stage, index) => {
        const count = counts.get(stage) ?? 0;
        const pressed = selected === stage;
        return (
          <li key={stage} data-empty={count === 0} style={{ "--i": index } as CSSProperties}>
            <button
              type="button"
              aria-pressed={pressed}
              aria-label={`${stage}: ${count}`}
              disabled={count === 0 && !pressed}
              onClick={() => onSelect(pressed ? null : stage)}
            >
              <b>{count}</b>
              <i aria-hidden="true" />
              <span>{stage}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
