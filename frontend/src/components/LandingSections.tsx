"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import BrandMark from "@/components/BrandMark";
import LevelSteps from "@/components/LevelSteps";
import ResumeLines from "@/components/ResumeLines";
import ScoreLine from "@/components/ScoreLine";
import StageLine from "@/components/StageLine";
import StageTrack from "@/components/StageTrack";
import WeekLine from "@/components/WeekLine";
import { mapApplication } from "@/components/ApplicationsProvider";
import { mapInterview } from "@/components/InterviewsProvider";
import { mapApiJob } from "@/components/JobsProvider";
import { mapResume } from "@/components/ResumesProvider";
import { mapSkill } from "@/components/SkillsProvider";
import { useSeen } from "@/hooks/useSeen";
import { createDemoData } from "@/lib/demo";
import type { ApplicationStatus } from "@/lib/applicationStatus";

/** Slides up and fades in the first time it scrolls into view. */
export function Rise({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  return <div ref={ref} className={`landing-rise ${className}`} data-seen={seen ?? undefined}>{children}</div>;
}

// The demo's sample data in the shape the pages use. Built in the browser on first use.
function buildSample() {
  const data = createDemoData();
  const jobs = data.jobs.map(mapApiJob);
  const resumes = data.resumes.map(mapResume);
  const applications = data.applications.map((item) => mapApplication(item, jobs, resumes));
  return {
    jobs,
    resumes,
    applications,
    interviews: data.interviews.map((item) => mapInterview(item, applications)),
    skills: data.skills.map(mapSkill),
    today: new Date().toLocaleDateString("en-CA"),
  };
}
let sample: ReturnType<typeof buildSample> | null = null;
const getSample = () => (sample ??= buildSample());
const ignore = () => {};

const TOUR: { page: string; tone?: string; title: string; line: string; drawing: () => ReactNode }[] = [
  {
    page: "jobs", tone: "jobs", title: "Jobs", line: "Save a job and see how well your resume matches it.",
    drawing: () => <ScoreLine jobs={getSample().jobs} selectedId={undefined} shownId={undefined} onSelect={ignore} />,
  },
  {
    page: "applications", tone: "applications", title: "Applications", line: "Every application on one line, from saved to offer.",
    drawing: () => {
      const counts = new Map<ApplicationStatus, number>();
      getSample().applications.forEach(({ status }) => counts.set(status, (counts.get(status) ?? 0) + 1));
      return <StageLine counts={counts} selected={null} onSelect={ignore} />;
    },
  },
  {
    page: "interviews", tone: "interviews", title: "Interviews", line: "Your week of interviews at a glance.",
    drawing: () => <WeekLine interviews={getSample().interviews} today={getSample().today} />,
  },
  {
    page: "resumes", tone: "resumes", title: "Resumes", line: "See which resume went to which job.",
    drawing: () => <ResumeLines resumes={getSample().resumes} applications={getSample().applications} />,
  },
  {
    page: "skills", tone: "skills", title: "Skills", line: "Rate your skills from beginner to expert.",
    drawing: () => <LevelSteps skills={getSample().skills} selected={null} onSelect={ignore} />,
  },
  {
    page: "dashboard", title: "Overview", line: "What needs you today comes first.",
    drawing: () => <StageTrack applications={getSample().applications} />,
  },
];

function TourBand({ item, flip }: { item: (typeof TOUR)[number]; flip: boolean }) {
  const [ref, seen] = useSeen<HTMLElement>();
  return (
    <section ref={ref} className="app-band landing-tour-band" data-tone={item.tone} data-flip={flip} aria-labelledby={`tour-${item.page}`}>
      <div className="landing-wrap landing-tour-grid">
        <div className="landing-rise" data-seen={seen ?? undefined}>
          <h3 id={`tour-${item.page}`} className="font-display">{item.title}</h3>
          <p>{item.line}</p>
          <Link href={`/demo?to=${item.page}`} className="landing-tour-link">Open in the demo</Link>
        </div>
        {/* A picture of the page, drawn from sample data; the text beside it says what it shows. */}
        <div className="landing-tour-drawing" inert aria-hidden="true">{seen && item.drawing()}</div>
      </div>
    </section>
  );
}

export function Tour() {
  return (
    <div>
      <h2 className="sr-only">A look at each page</h2>
      {TOUR.map((item, index) => <TourBand key={item.page} item={item} flip={index % 2 === 1} />)}
    </div>
  );
}

const STEPS = [
  "Pick a resume and a job.",
  "Check exactly what will be sent, and remove anything private.",
  "Read the match, requirement by requirement.",
];

export function MatchSteps() {
  return (
    <Rise>
      <section className="landing-steps" aria-labelledby="steps-title">
        <h2 id="steps-title" className="font-display">How the resume match works</h2>
        <ol>
          {STEPS.map((step, index) => (
            <li key={step}><b aria-hidden="true">{index + 1}</b><p>{step}</p></li>
          ))}
        </ol>
      </section>
    </Rise>
  );
}

/** The pine ending, part one: one more way into the demo. Sits in main; the footer follows it. */
export function Closing() {
  return (
    <section className="app-band landing-ending" aria-labelledby="close-title">
      <div className="landing-wrap landing-close">
        <Rise>
          <h2 id="close-title" className="font-display">Ready when you are.</h2>
          <p>The demo needs no account and saves nothing.</p>
          <Link href="/demo" className="landing-button" data-main>Try the demo</Link>
        </Rise>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="app-band landing-ending">
      <div className="landing-wrap landing-footer">
        <Link href="/" className="landing-logo font-display" aria-label="CareerTrack home">
          <BrandMark tone="white" className="h-9 w-9" />
          CareerTrack
        </Link>
        <nav aria-label="Footer">
          <ul>
            <li><Link href="/demo">Try the demo</Link></li>
            <li><Link href="/login">Sign in</Link></li>
            <li><Link href="/register">Create account</Link></li>
          </ul>
        </nav>
        <p>A portfolio project. Private by design.</p>
      </div>
    </footer>
  );
}
