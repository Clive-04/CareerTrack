import type { Job } from "@/components/JobsProvider";

export type ScoreMark = {
  /** Place on the line, from 0 to 1. */
  at: number;
  /** Best score first. More than one when their marks would touch. */
  jobs: Job[];
};

/** Puts scored jobs on a line. Marks closer than `gap` pixels become one, placed at its best score. */
export function getScoreLine(jobs: Job[], width: number, gap: number) {
  const scored = jobs
    .filter((job) => job.latestAnalysisScore !== null)
    .toSorted((a, b) => b.latestAnalysisScore! - a.latestAnalysisScore!);
  const lowest = scored.at(-1)?.latestAnalysisScore ?? 60;
  // Most scores are above 60, so the line starts there unless one is lower.
  const start = Math.min(60, Math.floor(lowest / 10) * 10);

  const marks: ScoreMark[] = [];
  for (const job of scored) {
    const at = (job.latestAnalysisScore! - start) / (100 - start);
    const previous = marks.at(-1);
    if (previous && (previous.at - at) * width < gap) previous.jobs.push(job);
    else marks.push({ at, jobs: [job] });
  }
  return { start, marks: marks.reverse() };
}
