import type { ReactNode } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { Application } from "@/components/ApplicationsProvider";
import type { Interview } from "@/components/InterviewsProvider";
import { daysBetween, formatTime, relativeDay, type NextStep } from "@/lib/nextSteps";

function safeMeetingUrl(location: string) {
  try {
    const url = new URL(location.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function Clock({ time }: { time: string }) {
  const [hours, minutes] = time.split(":").map(Number);
  return (
    <svg className="app-clock" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="47" />
      {Array.from({ length: 12 }, (_, hour) => (
        <path key={hour} d={hour % 3 === 0 ? "M50 6v12" : "M50 6v7"} transform={`rotate(${hour * 30} 50 50)`} />
      ))}
      <g className="app-clock-hands">
        <path d="M50 50V20" transform={`rotate(${minutes * 6} 50 50)`} />
        <path d="M50 50V29" transform={`rotate(${(hours % 12) * 30 + minutes / 2} 50 50)`} />
      </g>
    </svg>
  );
}

function Lead({ title, detail, actions, when, quiet }: { title: string; detail: ReactNode; actions?: ReactNode; when?: ReactNode; quiet?: boolean }) {
  return (
    <section className="app-lead" aria-labelledby="lead-title" data-quiet={quiet}>
      <div className="min-w-0">
        <h2 id="lead-title">{title}</h2>
        <p className="mt-1 text-[var(--page-soft)]">{detail}</p>
        {actions && <div className="app-lead-actions">{actions}</div>}
      </div>
      {when && <div className="app-lead-when">{when}</div>}
    </section>
  );
}

/** The most urgent thing to do, in the color area of the Overview. */
export default function OverviewLead({
  step,
  today,
  applications,
  interviews,
}: {
  step: NextStep | undefined;
  today: string;
  applications: Application[];
  interviews: Interview[];
}) {
  if (!step) {
    const later = interviews
      .filter((interview) => interview.status === "Scheduled" && interview.date > today)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];
    if (!later) return <Lead quiet title="Nothing needs you today" detail="No interviews coming up." />;

    const date = new Date(`${later.date}T12:00:00`);
    return (
      <Lead
        quiet
        title="Nothing needs you today"
        detail={<>Your next interview is with <Link href="/interviews" className="font-semibold text-white underline underline-offset-4">{later.company}</Link>{later.time && ` at ${formatTime(later.time)}`}.</>}
        when={
          <time dateTime={later.date}>
            <span>{date.toLocaleDateString("en-US", { weekday: "long" })}</span>
            <b>{date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</b>
          </time>
        }
      />
    );
  }

  const interview = interviews.find(({ id }) => step.id === `interview-${id}`);
  if (interview) {
    const meetingUrl = safeMeetingUrl(interview.location);
    return (
      <Lead
        title={`Interview with ${interview.company}`}
        detail={`${interview.position}, ${interview.type.toLowerCase()} interview`}
        actions={
          <>
            {meetingUrl && (
              <a href={meetingUrl} target="_blank" rel="noopener noreferrer" className="app-button-light">
                Join meeting
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
            <Link href="/interviews" className="app-button-ghost-dark">Prep notes</Link>
          </>
        }
        when={
          <>
            {interview.time && <Clock time={interview.time} />}
            <time dateTime={interview.time ? `${interview.date}T${interview.time}` : interview.date}>
              <span>{relativeDay(interview.date, today)}</span>
              {interview.time && <b>{formatTime(interview.time)}</b>}
            </time>
          </>
        }
      />
    );
  }

  const waiting = applications.find(({ id }) => step.id === `follow-up-${id}`);
  return (
    <Lead
      title={step.title}
      detail={waiting ? `${waiting.position}, no reply since you applied` : step.detail}
      actions={<Link href={step.href} className="app-button-light">{step.actionLabel}</Link>}
      when={waiting && <p><span>Waiting</span><b>{daysBetween(waiting.dateApplied, today)} days</b></p>}
    />
  );
}
