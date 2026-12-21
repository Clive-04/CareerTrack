import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Application } from "@/components/ApplicationsProvider";
import type { Interview } from "@/components/InterviewsProvider";
import ResumeLines from "@/components/ResumeLines";
import type { Resume } from "@/components/ResumesProvider";
import WeekLine from "@/components/WeekLine";

describe("WeekLine", () => {
  it("shows seven days, one time or a count, and only scheduled interviews", () => {
    const interview = (date: string, time: string, status = "Scheduled") => ({ id: date + time, date, time, status }) as Interview;
    render(<WeekLine today="2026-12-28" interviews={[
      interview("2026-12-28", "14:00"), interview("2026-12-30", "16:30"), interview("2026-12-30", "09:00"),
      interview("2026-12-31", "09:00", "Cancelled"), interview("2027-01-04", "09:00"),
    ]} />);
    const days = screen.getAllByRole("listitem");
    expect(days).toHaveLength(7);
    expect(days[0]).toHaveTextContent("28Today2:00 PM");
    expect(days[2]).toHaveTextContent("2 interviews");
    expect(days.map((day) => day.dataset.empty)).toEqual(["false", "true", "false", "true", "true", "true", "true"]);
    expect(days[6]).toHaveTextContent("3Sun");
  });
});

describe("ResumeLines", () => {
  const resume = (id: string, isDefault = false) => ({ id, name: `Resume ${id}`, isDefault }) as Resume;
  const use = (resumeId: string, company: string, dateApplied: string) => ({ id: company, resumeId, company, dateApplied }) as Application;

  it("shows the three most used resumes with their two latest companies", () => {
    render(<ResumeLines resumes={["a", "b", "c", "d"].map((id) => resume(id))} applications={[
      use("b", "Old", "2026-11-01"), use("b", "New", "2026-12-01"), use("b", "Middle", "2026-11-20"), use("c", "Only", "2026-11-01"),
    ]} />);
    const lines = within(screen.getByRole("list", { name: "Where each resume was used" })).getAllByRole("list").map((line) => within(line).getAllByRole("listitem").map((item) => item.textContent));
    expect(lines).toEqual([["Resume b", "New", "Middle", "+1"], ["Resume c", "Only"], ["Resume a", "Not used yet"]]);
  });

  it("shows only the default resume when none was used", () => {
    render(<ResumeLines resumes={[resume("a"), resume("b", true)]} applications={[]} />);
    expect(screen.getByText("Resume b")).toBeInTheDocument();
    expect(screen.queryByText("Resume a")).not.toBeInTheDocument();
  });
});
