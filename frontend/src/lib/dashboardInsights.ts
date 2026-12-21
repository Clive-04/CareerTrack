import type { Job } from "@/components/JobsProvider";

export function getAiDashboardInsights(jobs: Job[]) {
  const analyzedJobs = jobs.filter((job) => job.latestAnalysisScore !== null);
  const freshAnalyses = analyzedJobs.filter((job) => !job.latestAnalysisIsStale);
  const outdatedAnalyses = analyzedJobs.filter((job) => job.latestAnalysisIsStale);
  const strongestMatch = [...freshAnalyses].sort(
    (a, b) => (b.latestAnalysisScore ?? 0) - (a.latestAnalysisScore ?? 0),
  )[0] ?? null;

  return {
    freshAnalyses,
    outdatedAnalyses,
    strongestMatch,
    notAnalyzedCount: jobs.length - analyzedJobs.length,
  };
}
