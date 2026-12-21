import type { CSSProperties } from "react";
import type { Interview } from "@/components/InterviewsProvider";
import { formatTime } from "@/lib/nextSteps";

/** Today and the six days after it, with the interviews on each. */
export default function WeekLine({ interviews, today }: { interviews: Interview[]; today: string }) {
  return (
    <ol className="app-stage-line app-week-line" aria-label="Next 7 days">
      {Array.from({ length: 7 }, (_, index) => {
        const day = new Date(`${today}T12:00:00`);
        day.setDate(day.getDate() + index);
        const date = day.toLocaleDateString("en-CA");
        const times = interviews
          .filter((interview) => interview.status === "Scheduled" && interview.date === date)
          .map(({ time }) => time)
          .sort();
        return (
          <li key={date} data-empty={times.length === 0} style={{ "--i": index } as CSSProperties}>
            <div>
              <b>{day.getDate()}</b>
              <i aria-hidden="true">{times.length > 1 && times.length}</i>
              <span>{index === 0 ? "Today" : day.toLocaleDateString("en-US", { weekday: "short" })}</span>
              {times.length === 1 && <small>{formatTime(times[0])}</small>}
              {times.length > 1 && (
                <small>
                  <span className="max-sm:sr-only">{times.length} interviews</span>
                  <span className="sm:hidden">{formatTime(times[0])}</span>
                </small>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
