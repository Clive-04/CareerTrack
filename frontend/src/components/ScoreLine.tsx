"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Job } from "@/components/JobsProvider";
import { getScoreLine } from "@/lib/scoreLine";

/** Resume match scores on one line. Press a mark to open the job, or the best of several. */
export default function ScoreLine({
  jobs,
  selectedId,
  shownId,
  onSelect,
}: {
  jobs: Job[];
  selectedId: string | undefined;
  /** The job a wide screen shows when none is selected. */
  shownId: string | undefined;
  onSelect: (id: string) => void;
}) {
  const lineRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const line = lineRef.current;
    if (!line) return;
    const measure = () => setWidth(line.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(line);
    return () => observer.disconnect();
  }, []);

  // Phones show no names, so a mark only needs room for a finger. Same limit as in globals.css.
  const isPhone = width > 0 && window.matchMedia("(max-width: 639px)").matches;
  const { start, marks } = getScoreLine(jobs, width, isPhone ? 44 : 84);

  if (marks.length === 0) {
    return <div ref={lineRef}><p className="app-score-empty">Compare a resume to see where each job lands.</p></div>;
  }

  return (
    <div ref={lineRef} className="app-score-line">
      <ul aria-label="Jobs by resume match">
        {width > 0 && marks.map((mark, index) => {
          const [best] = mark.jobs;
          const count = mark.jobs.length;
          const isStale = best.latestAnalysisIsStale;
          const opens = `${best.position} at ${best.company}`;
          return (
            <li key={best.id} style={{ "--at": mark.at, "--i": index } as CSSProperties}>
              <button
                type="button"
                onClick={() => onSelect(best.id)}
                aria-current={mark.jobs.some(({ id }) => id === selectedId) ? "true" : undefined}
                data-default={mark.jobs.some(({ id }) => id === shownId)}
                data-stale={isStale}
                aria-label={count > 1
                  ? `${count} jobs from ${mark.jobs.at(-1)!.latestAnalysisScore} to ${best.latestAnalysisScore} out of 100. Opens ${opens}${isStale ? ", out of date" : ""}`
                  : `${opens}: ${best.latestAnalysisScore} out of 100${isStale ? ", out of date" : ""}`}
              >
                <b>{best.latestAnalysisScore}</b>
                <i>{count > 1 && count}</i>
                <span>{count > 1 ? `${count} jobs` : best.company}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {/* An end number makes way for a company name in the same spot. */}
      <span aria-hidden="true" data-taken={marks[0].at * width < 70}>{start}</span>
      <span aria-hidden="true" data-taken={(1 - marks.at(-1)!.at) * width < 70}>100</span>
    </div>
  );
}
