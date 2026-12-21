import { describe, expect, it } from "vitest";
import type { Job } from "@/components/JobsProvider";
import { getScoreLine } from "@/lib/scoreLine";

const jobs = (...scores: (number | null)[]) => scores.map((latestAnalysisScore, index) => ({ id: `${index}`, latestAnalysisScore }) as Job);
const scores = (line: ReturnType<typeof getScoreLine>) => line.marks.map((mark) => mark.jobs.map((job) => job.latestAnalysisScore));

describe("getScoreLine", () => {
  it("starts at 60, or at the ten below a lower score", () => {
    expect(getScoreLine(jobs(84, 60), 1000, 84).start).toBe(60);
    expect(getScoreLine(jobs(84, 47), 1000, 84).start).toBe(40);
    expect(getScoreLine(jobs(0, 100), 1000, 84).marks.map(({ at }) => at)).toEqual([0, 1]);
  });

  it("joins scores that would touch, best first, and leaves the rest apart", () => {
    // 40 points over 1000 pixels: 25 pixels a point.
    expect(scores(getScoreLine(jobs(71, 80, 78, 77), 1000, 84))).toEqual([[71], [80, 78, 77]]);
    expect(scores(getScoreLine(jobs(80, 80), 1000, 84))).toEqual([[80, 80]]);
  });

  it("leaves out jobs without a score", () => {
    expect(scores(getScoreLine(jobs(null, 72), 1000, 84))).toEqual([[72]]);
    expect(getScoreLine(jobs(null), 1000, 84)).toEqual({ start: 60, marks: [] });
  });
});
