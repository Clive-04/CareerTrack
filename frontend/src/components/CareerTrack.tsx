import type { CSSProperties } from "react";
import { TRACK_STAGES, type ApplicationStatus } from "@/lib/applicationStatus";

/** Where one open application stands. The marker slides when its status changes. */
export function CareerTrack({ status, className = "" }: { status: ApplicationStatus; className?: string }) {
  const current = TRACK_STAGES.indexOf(status);

  return (
    <div className={`career-track ${className}`} style={{ "--at": current / (TRACK_STAGES.length - 1) } as CSSProperties} aria-hidden="true">
      {TRACK_STAGES.map((stage, index) => <i key={stage} data-passed={index <= current} />)}
      <b />
    </div>
  );
}
