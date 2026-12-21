"use client";

import Link from "next/link";
import { FileUp, Plus } from "lucide-react";
import OverviewLead from "@/components/OverviewLead";
import ScoreRing from "@/components/ScoreRing";
import StageTrack from "@/components/StageTrack";
import WorkspacePage from "@/components/WorkspacePage";
import { CareerTrack } from "@/components/CareerTrack";
import { ListSkeleton } from "@/components/Skeleton";
import { useApplications } from "@/components/ApplicationsProvider";
import { useJobs } from "@/components/JobsProvider";
import { useInterviews } from "@/components/InterviewsProvider";
import { useResumes } from "@/components/ResumesProvider";
import { getAiDashboardInsights } from "@/lib/dashboardInsights";
import { isClosedStatus } from "@/lib/applicationStatus";
import { getNextSteps, isInterviewOver } from "@/lib/nextSteps";

export default function DashboardPage() {
  const { applications, isLoading: applicationsLoading, error: applicationsError } = useApplications();
  const { jobs, isLoading: jobsLoading, error: jobsError } = useJobs();
  const { interviews, isLoading: interviewsLoading, error: interviewsError } = useInterviews();
  const { resumes, isLoading: resumesLoading, error: resumesError } = useResumes();
  const now = new Date();
  const today = now.toLocaleDateString("en-CA");
  // Advice from half the data would be wrong, so one failed load replaces the whole page.
  const loadError = jobsError || applicationsError || interviewsError || resumesError;
  const isLoading = applicationsLoading || jobsLoading || interviewsLoading || resumesLoading;
  const isNewWorkspace = jobs.length === 0 && applications.length === 0;
  const isReady = !loadError && !isLoading && !isNewWorkspace;

  const [lead, ...nextSteps] = getNextSteps({ today, jobs, applications, interviews: interviews.filter((interview) => !isInterviewOver(interview, now)), resumeCount: resumes.length });
  const { strongestMatch, outdatedAnalyses } = getAiDashboardInsights(jobs);
  const bestMatch = strongestMatch
    ?? outdatedAnalyses.toSorted((a, b) => (b.latestAnalysisScore ?? 0) - (a.latestAnalysisScore ?? 0))[0];
  const closedCount = applications.filter(({ status }) => isClosedStatus(status)).length;

  return (
    <WorkspacePage
      title="Overview"
      overlap
      action={
        <Link href="/jobs?new=1" className="app-band-action">
          <Plus size={18} aria-hidden="true" />
          <span>Add job</span>
        </Link>
      }
      line={isReady && <OverviewLead step={lead} today={today} applications={applications} interviews={interviews} />}
    >
      {loadError ? (
        <p role="alert" className="app-notice-error">{loadError}</p>
      ) : isLoading ? (
        <ListSkeleton rows={4} label="Loading your next steps" />
      ) : isNewWorkspace ? (
        <section className="app-card">
          <CareerTrack status="Saved" className="max-w-xs" />
          <h2 className="app-section-title mt-6">Start with your first role</h2>
          <p className="mt-2 max-w-md text-sm text-[#5e5a52]">
            Save a posting, compare your resume, and track every stage here.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/jobs?new=1" className="app-button-primary max-md:min-h-11">
              <Plus size={16} aria-hidden="true" />
              Add job
            </Link>
            {resumes.length === 0 && (
              <Link href="/resumes" className="app-button-tonal max-md:min-h-11">
                <FileUp size={16} aria-hidden="true" />
                Upload resume
              </Link>
            )}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
          <section className="app-card" aria-labelledby="next-steps-title">
            <h2 id="next-steps-title" className="app-section-title">Next steps</h2>
            {nextSteps.length === 0 ? (
              <p className="mt-3 text-sm text-[#5e5a52]">New steps will show up here.</p>
            ) : (
              <ul className="mt-1 divide-y divide-[var(--rule)]">
                {nextSteps.map((step) => (
                  <li key={step.id} className="flex items-center gap-3.5 py-3 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{step.title}</h3>
                      <p className="text-sm text-[#5e5a52]">{step.detail}</p>
                    </div>
                    <Link href={step.href} aria-label={`${step.actionLabel}: ${step.title}`} className="app-button-secondary shrink-0 max-md:min-h-11">{step.actionLabel}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="app-card !border-[#f3c95b] !bg-[#f3c95b]" aria-labelledby="best-match-title">
            <h2 id="best-match-title" className="app-section-title">Best resume match</h2>
            {bestMatch ? (
              <div className="mt-3.5 flex flex-wrap items-center gap-4">
                <ScoreRing score={bestMatch.latestAnalysisScore ?? 0} />
                <p className="min-w-0 flex-1 basis-24 text-sm text-[#4c3d12]">
                  out of 100 for {bestMatch.company}
                  {bestMatch.latestAnalysisIsStale && <span className="block font-semibold">Out of date</span>}
                </p>
                <Link href={`/jobs?analysis=${encodeURIComponent(bestMatch.id)}&view=history`} className="app-button-secondary shrink-0 max-md:min-h-11">See why</Link>
              </div>
            ) : (
              <>
                <p className="mt-3 text-sm text-[#4c3d12]">No comparison yet. Open a job to compare your resume with it.</p>
                <Link href="/jobs" className="app-button-secondary mt-4 max-md:min-h-11">Open jobs</Link>
              </>
            )}
          </section>

          <section className="app-card lg:col-span-2" aria-labelledby="applications-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="applications-title" className="app-section-title">Your applications</h2>
              {applications.length > 0 && (
                <Link href="/applications" className="text-sm text-[#5e5a52] underline-offset-4 hover:underline max-md:inline-flex max-md:min-h-11 max-md:items-center">
                  {applications.length - closedCount} open, {closedCount} closed
                </Link>
              )}
            </div>
            {applications.length === 0
              ? <p className="mt-3 text-sm text-[#5e5a52]">Track your first application from Jobs.</p>
              : <StageTrack applications={applications} />}
          </section>
        </div>
      )}
    </WorkspacePage>
  );
}
