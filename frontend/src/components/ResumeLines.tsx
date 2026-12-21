import type { CSSProperties } from "react";
import type { Application } from "@/components/ApplicationsProvider";
import type { Resume } from "@/components/ResumesProvider";

const RESUMES_SHOWN = 3;
const COMPANIES_SHOWN = 2;

/** Where each resume was used: the most used ones, each with its latest companies. */
export default function ResumeLines({ resumes, applications }: { resumes: Resume[]; applications: Application[] }) {
  const usage = resumes
    .map((resume) => ({
      resume,
      companies: applications
        .filter(({ resumeId }) => resumeId === resume.id)
        .toSorted((a, b) => b.dateApplied.localeCompare(a.dateApplied))
        .map(({ company }) => company),
    }))
    .toSorted((a, b) => b.companies.length - a.companies.length || Number(b.resume.isDefault) - Number(a.resume.isDefault));
  const nothingUsed = usage.every(({ companies }) => companies.length === 0);

  return (
    <ul className="app-resume-lines" aria-label="Where each resume was used">
      {usage.slice(0, nothingUsed ? 1 : RESUMES_SHOWN).map(({ resume, companies }) => {
        const more = companies.length - COMPANIES_SHOWN;
        const stops = companies.length === 0 ? 1 : Math.min(companies.length, COMPANIES_SHOWN) + (more > 0 ? 1 : 0);
        return (
          <li key={resume.id} style={{ flexGrow: stops + 1 }}>
            <ol className="app-stage-line" data-unused={companies.length === 0}>
              <li style={{ "--i": 0 } as CSSProperties}><div><i aria-hidden="true" /><span>{resume.name}</span></div></li>
              {companies.length === 0 && <li data-empty="true" style={{ "--i": 1 } as CSSProperties}><div><i aria-hidden="true" /><span>Not used yet</span></div></li>}
              {companies.slice(0, COMPANIES_SHOWN).map((company, index) => (
                <li key={index} style={{ "--i": index + 1 } as CSSProperties}><div><i aria-hidden="true" /><span>{company}</span></div></li>
              ))}
              {more > 0 && <li style={{ "--i": COMPANIES_SHOWN + 1 } as CSSProperties}><div><i aria-hidden="true" /><span>+{more}</span></div></li>}
            </ol>
          </li>
        );
      })}
    </ul>
  );
}
