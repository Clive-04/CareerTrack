import { Fragment } from "react";
import {
  TRACK_STAGES,
  getTrackStops,
  isClosedStatus,
  statusTone,
  type ApplicationStatus,
} from "@/lib/applicationStatus";

const BAR_COLORS: Record<string, { bar: string; text: string }> = {
  success: { bar: "#15382c", text: "#15382c" },
  active: { bar: "#1e3369", text: "#1e3369" },
  caution: { bar: "#b47408", text: "#7a4c04" },
  neutral: { bar: "#787266", text: "#5e5a52" },
  closed: { bar: "#8a8478", text: "#5e5a52" },
  danger: { bar: "#b42318", text: "#b42318" },
};

export function CareerTrack({
  status,
  className = "",
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  const stops = getTrackStops(status);

  return (
    <div className={`career-track ${className}`} aria-hidden="true">
      {stops.map((stop, index) => (
        <Fragment key={stop.stage}>
          {index > 0 && (
            <span
              className="career-track-line"
              data-state={stop.state === "passed" || stop.state === "current" ? "passed" : "upcoming"}
            />
          )}
          <span
            className="career-track-stop"
            data-state={stop.state}
            data-outcome={status === "Offer" ? "offer" : undefined}
            title={stop.stage}
          />
        </Fragment>
      ))}
    </div>
  );
}

/**
 * Editorial progress bar with AA-compliant stage label + semantic marker.
 */
export function TelemetryProgress({ status }: { status: ApplicationStatus }) {
  const stageIndex = TRACK_STAGES.indexOf(status as (typeof TRACK_STAGES)[number]);
  const closed = isClosedStatus(status);
  const step = stageIndex >= 0 ? stageIndex + 1 : 0;
  const pct = closed ? 100 : Math.round((step / TRACK_STAGES.length) * 100);
  const tone = statusTone(status);
  const colors = BAR_COLORS[tone] ?? BAR_COLORS.active;

  return (
    <div className="flex items-center gap-2.5">
      <div className="app-telemetry-track max-w-[10.5rem]" aria-hidden="true">
        <div
          className="app-telemetry-fill"
          style={{ width: `${pct}%`, backgroundColor: colors.bar }}
        />
      </div>
      <span
        className="tabular-nums shrink-0 text-xs font-semibold"
        style={{ color: colors.text }}
      >
        {closed ? status : `Stage ${step}/${TRACK_STAGES.length}`}
      </span>
      <span
        className="career-track-stop sr-only"
        data-state={closed ? "ended" : "current"}
        title={status}
      />
    </div>
  );
}

export function StatusChip({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`app-chip app-chip-${statusTone(status)}`}>
      {isClosedStatus(status) && <span aria-hidden="true">■</span>}
      {status}
    </span>
  );
}

export function ApplicationProgress({ status }: { status: ApplicationStatus }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <StatusChip status={status} />
      <CareerTrack status={status} className="w-full max-w-44" />
    </div>
  );
}
