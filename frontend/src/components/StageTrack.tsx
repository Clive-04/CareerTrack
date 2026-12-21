import type { CSSProperties } from "react";
import Link from "next/link";
import type { Application } from "@/components/ApplicationsProvider";
import { TRACK_STAGES } from "@/lib/applicationStatus";

const COMPANIES_SHOWN = 2;

/** Every open application on one track. A stage opens Applications, filtered to it. */
export default function StageTrack({ applications }: { applications: Application[] }) {
  const stages = TRACK_STAGES.map((stage) => ({ stage, companies: applications.filter(({ status }) => status === stage).map(({ company }) => company) }));
  const furthest = stages.findLastIndex(({ companies }) => companies.length > 0);

  return (
    <ol className="app-stage-track">
      {stages.map(({ stage, companies }, index) => {
        const content = (
          <>
            <b>{companies.length}</b>
            <i aria-hidden="true" />
            <span className="app-stage-name">{stage}</span>
            {companies.length > 0 && (
              <span className="app-stage-companies">
                {companies.slice(0, COMPANIES_SHOWN).map((company, position) => <span key={position}>{company}</span>)}
                {companies.length > COMPANIES_SHOWN && <span>+{companies.length - COMPANIES_SHOWN}</span>}
              </span>
            )}
          </>
        );
        return (
          <li key={stage} data-empty={companies.length === 0} data-reached={index <= furthest} style={{ "--i": index } as CSSProperties}>
            {companies.length > 0
              ? <Link href={`/applications?status=${encodeURIComponent(stage)}`}>{content}</Link>
              : <div>{content}</div>}
          </li>
        );
      })}
    </ol>
  );
}
