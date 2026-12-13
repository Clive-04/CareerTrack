"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  FileUp,
  Plus,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import WorkspaceLayout from "@/components/WorkspaceLayout";
import { CareerTrack, StatusChip } from "@/components/CareerTrack";
import { CobaltOrbitArt, MarigoldWaveArt, PineCompassArt } from "@/components/EditorialArt";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ListSkeleton } from "@/components/Skeleton";
import { useApplications } from "@/components/ApplicationsProvider";
import { useJobs } from "@/components/JobsProvider";
import { useInterviews } from "@/components/InterviewsProvider";
import { useResumes } from "@/components/ResumesProvider";
import { getApplicationPipeline } from "@/lib/dashboardInsights";
import { isActiveStatus } from "@/lib/applicationStatus";
import { daysBetween, formatTime, getNextSteps, relativeDay } from "@/lib/nextSteps";

function localToday() {
  return new Date().toLocaleDateString("en-CA");
}

function safeMeetingUrl(location: string) {
  try {
    const url = new URL(location.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

const MONOGRAM_STYLES = [
  "bg-[#e8f5ee] text-[#15382c]",
  "bg-[#eef2ff] text-[#1e3369]",
  "bg-[#fef7e0] text-[#8a5308]",
  "bg-[#ebe6da] text-[#171614]",
];

export default function DashboardPage() {
  const { applications, isLoading: applicationsLoading } = useApplications();
  const { jobs, isLoading: jobsLoading } = useJobs();
  const { interviews, isLoading: interviewsLoading } = useInterviews();
  const { resumes, isLoading: resumesLoading } = useResumes();
  const [ringReady, setRingReady] = useState(false);
  const today = localToday();
  const isLoading = applicationsLoading || jobsLoading || interviewsLoading || resumesLoading;

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setRingReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const nextSteps = getNextSteps({ today, jobs, applications, interviews, resumeCount: resumes.length });

  const thisWeek = interviews
    .filter((interview) => interview.status === "Scheduled")
    .filter((interview) => {
      const days = daysBetween(today, interview.date);
      return days >= 0 && days <= 7;
    })
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const spotlightInterview = thisWeek[0] ?? null;
  const spotlightUrl = spotlightInterview ? safeMeetingUrl(spotlightInterview.location) : null;

  const topMatchedJob = [...jobs]
    .filter((job) => job.latestAnalysisScore !== null)
    .sort((a, b) => (b.latestAnalysisScore ?? 0) - (a.latestAnalysisScore ?? 0))[0] ?? null;
  const topScore = topMatchedJob?.latestAnalysisScore ?? null;
  const ringOffset =
    ringReady && topScore !== null
      ? 201 * (1 - Math.min(100, Math.max(0, topScore)) / 100)
      : 201;

  const nudgeStep = nextSteps.find((step) => step.kind !== "interview") ?? nextSteps[0] ?? null;

  const recentApplications = [...applications]
    .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied) || b.id.localeCompare(a.id))
    .slice(0, 4);

  const pipeline = getApplicationPipeline(applications);
  const countFor = (status: string) => pipeline.find((item) => item.status === status)?.count ?? 0;
  const activeCount = applications.filter((application) => isActiveStatus(application.status)).length;
  const closedCount = countFor("Rejected") + countFor("Withdrawn");
  const isNewWorkspace = !isLoading && jobs.length === 0 && applications.length === 0;

  const snapshotTiles = [
    {
      label: "Interviewing",
      count: countFor("Interview") + countFor("Final interview"),
      href:
        countFor("Final interview") > 0 && countFor("Interview") === 0
          ? "/applications?status=Final%20interview"
          : countFor("Interview") > 0 && countFor("Final interview") === 0
            ? "/applications?status=Interview"
            : "/applications",
    },
    { label: "Applied", count: countFor("Applied"), href: "/applications?status=Applied" },
    { label: "Saved", count: countFor("Saved"), href: "/applications?status=Saved" },
    { label: "Offers", count: countFor("Offer"), href: "/applications?status=Offer" },
  ];

  return (
    <WorkspaceLayout>
      <div className="app-page space-y-6">
        <PageHeader
          title="Overview"
          action={
            <>
              <Link href="/jobs" className="app-button-secondary">
                Compare resume
              </Link>
              <Link href="/jobs?new=1" className="app-button-primary">
                <Plus size={16} aria-hidden="true" />
                Add job
              </Link>
            </>
          }
        />

        {isLoading ? (
          <ListSkeleton rows={4} label="Loading your next steps" />
        ) : isNewWorkspace ? (
          <section className="app-bento relative overflow-hidden border border-[#dfd9ca] bg-white px-6 py-10 sm:px-10" style={{ "--b": 0 } as CSSProperties}>
            <CareerTrack status="Saved" className="max-w-xs" />
            <h2 className="app-section-title mt-6">Start with your first role</h2>
            <p className="mt-2 max-w-md text-sm text-[#5e5a52]">
              Save a posting, compare your resume, and track every stage here.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/jobs?new=1" className="app-button-primary">
                <Plus size={16} aria-hidden="true" />
                Add job
              </Link>
              {resumes.length === 0 && (
                <Link href="/resumes" className="app-button-tonal">
                  <FileUp size={16} aria-hidden="true" />
                  Upload resume
                </Link>
              )}
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 1. Botanical Pine Hero Spotlight Bento (8 cols) */}
            <article
              className="app-bento relative flex min-h-[15.5rem] flex-col justify-between overflow-hidden bg-[#15382c] p-6 text-[#f7f4ec] sm:p-7 lg:col-span-8"
              style={{ "--b": 0 } as CSSProperties}
            >
              <PineCompassArt />
              {spotlightInterview ? (
                <>
                  <div className="relative">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#f3c95b]">
                      <span className="app-pulse-dot h-2 w-2 rounded-full bg-[#f3c95b]" aria-hidden="true" />
                      {relativeDay(spotlightInterview.date, today)} · {formatTime(spotlightInterview.time)} · {spotlightInterview.type}
                    </p>
                    <h2 className="font-display mt-3 max-w-[18ch] text-[1.875rem] leading-[1.1] text-white sm:text-[2.25rem]">
                      {spotlightInterview.company}
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-[#b7d3c6]">
                      {spotlightInterview.position}
                    </p>
                  </div>
                  <div className="relative mt-6 flex flex-wrap gap-2.5">
                    {spotlightUrl && (
                      <a
                        href={spotlightUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="app-button-light group"
                      >
                        Join meeting
                        <ExternalLink size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </a>
                    )}
                    <Link href="/interviews" className="app-button-ghost-dark">
                      Prep notes
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div className="relative">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#f3c95b]">
                      <span className="app-pulse-dot h-2 w-2 rounded-full bg-[#f3c95b]" aria-hidden="true" />
                      {activeCount} active
                    </p>
                    <h2 className="font-display mt-3 max-w-[19ch] text-[1.875rem] leading-[1.1] text-white sm:text-[2.25rem]">
                      {nextSteps[0]?.title ?? "All caught up."}
                    </h2>
                  </div>
                  <div className="relative mt-6 flex flex-wrap gap-2.5">
                    <Link href={nextSteps[0]?.href ?? "/jobs"} className="app-button-light group">
                      {nextSteps[0]?.actionLabel ?? "Open jobs"}
                      <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                    <Link href="/applications" className="app-button-ghost-dark">
                      Applications
                    </Link>
                  </div>
                </>
              )}
            </article>

            {/* 2. Deep Cobalt Top Resume Match Bento (4 cols) */}
            <article
              className="app-bento relative flex min-h-[15.5rem] flex-col justify-between overflow-hidden bg-[#1e3369] p-6 text-white sm:p-7 lg:col-span-4"
              style={{ "--b": 1 } as CSSProperties}
            >
              <CobaltOrbitArt />
              <p className="relative text-xs font-semibold text-[#c3d2f7]">Top resume match</p>
              <div className="relative my-2 flex items-center justify-between gap-3">
                <p className="font-serif-tall text-[4.75rem] leading-[0.88] text-white">
                  {topScore !== null ? `${topScore}%` : "—"}
                </p>
                <svg className="h-[4.75rem] w-[4.75rem] -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
                  <circle cx="38" cy="38" r="32" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="7" />
                  <circle
                    cx="38"
                    cy="38"
                    r="32"
                    fill="none"
                    stroke="#6ee7b7"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray="201"
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </svg>
              </div>
              <div className="relative flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-xs text-[#c3d2f7]">
                  {topMatchedJob ? topMatchedJob.company : "No comparison yet"}
                </p>
                <Link
                  href={topMatchedJob ? `/jobs?analysis=${encodeURIComponent(topMatchedJob.id)}&view=history` : "/jobs"}
                  className="app-button-ghost-dark app-button-compact group shrink-0"
                >
                  Inspect
                  <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* 3. Active Applications Editorial Card (8 cols) */}
            <ScrollReveal delayMs={60} className="lg:col-span-8">
              <section
                aria-labelledby="recent-title"
                className="app-bento h-full border border-[#dfd9ca] bg-white/95 p-6 backdrop-blur-sm"
                style={{ "--b": 2 } as CSSProperties}
              >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="recent-title" className="app-section-title">Recent applications</h2>
                {applications.length > 0 && (
                  <Link href="/applications" className="app-button-secondary app-button-compact group">
                    All {applications.length}
                    <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {recentApplications.length === 0 ? (
                <p className="py-4 text-sm text-[#5e5a52]">
                  Track your first application from Jobs.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {recentApplications.map((application, index) => (
                    <li key={application.id}>
                      <Link
                        href={`/applications?q=${encodeURIComponent(application.position)}`}
                        className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-transparent px-3.5 py-3 transition-all duration-200 hover:translate-x-1.5 hover:border-[#dfd9ca] hover:bg-[#f3f0e8]"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            aria-hidden="true"
                            className={`font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base font-bold transition-transform duration-200 group-hover:scale-105 ${MONOGRAM_STYLES[index % MONOGRAM_STYLES.length]}`}
                          >
                            {application.company.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[0.9375rem] font-semibold text-[#171614]">{application.position}</p>
                            <p className="truncate text-xs text-[#5e5a52]">{application.company}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <StatusChip status={application.status} />
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#dfd9ca] bg-white px-3 py-1 text-xs font-semibold text-[#171614] transition-colors group-hover:border-[#171614]">
                            Open
                            <ArrowRight size={11} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              </section>
            </ScrollReveal>

            {/* 4. Right Column Stack: Warm Marigold Next Step + Pipeline Snapshot (4 cols) */}
            <div className="flex flex-col gap-5 lg:col-span-4">
              <ScrollReveal delayMs={130}>
                <section
                  aria-labelledby="next-steps-title"
                  className="app-bento relative overflow-hidden bg-[#f3c95b] p-6 text-[#171614]"
                  style={{ "--b": 3 } as CSSProperties}
                >
                <MarigoldWaveArt />
                <p id="next-steps-title" className="relative text-xs font-bold text-[#4c3d12]">Next steps</p>
                {nudgeStep ? (
                  <>
                    <h3 className="font-display relative mt-2 text-[1.375rem] leading-snug text-[#171614]">
                      {nudgeStep.title}
                    </h3>
                    <Link href={nudgeStep.href} className="app-button-primary app-button-compact group relative mt-4">
                      {nudgeStep.actionLabel}
                      <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <p className="relative mt-2 text-sm text-[#4c3d12]">All clear.</p>
                )}
                </section>
              </ScrollReveal>

              <ScrollReveal delayMs={200}>
                <section
                  aria-labelledby="pipeline-title"
                  className="app-bento border border-[#dfd9ca] bg-white/95 p-6 backdrop-blur-sm"
                  style={{ "--b": 4 } as CSSProperties}
                >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 id="pipeline-title" className="font-display text-lg font-semibold text-[#171614]">
                    Where things stand
                  </h2>
                  <span className="tabular-nums text-xs text-[#5e5a52]">
                    {activeCount} active · {closedCount} closed
                  </span>
                </div>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  {snapshotTiles.map((tile) => (
                    <Link
                      key={tile.label}
                      href={tile.href}
                      className="group rounded-2xl border border-[#dfd9ca] bg-[#f3f0e8]/80 p-3.5 transition-all duration-200 hover:-translate-y-1 hover:border-[#171614] hover:bg-white"
                    >
                      <span className="font-serif-tall block text-[2.25rem] leading-none text-[#171614]">
                        {String(tile.count).padStart(2, "0")}
                      </span>
                      <span className="mt-1.5 flex items-center justify-between text-xs font-semibold text-[#5e5a52] group-hover:text-[#171614]">
                        <span>{tile.label}</span>
                        <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
                </section>
              </ScrollReveal>
            </div>
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
