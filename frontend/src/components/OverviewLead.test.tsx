import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Application } from "@/components/ApplicationsProvider";
import type { Interview } from "@/components/InterviewsProvider";
import OverviewLead from "@/components/OverviewLead";
import StageTrack from "@/components/StageTrack";
import type { ApplicationStatus } from "@/lib/applicationStatus";
import { getNextSteps } from "@/lib/nextSteps";

const today = "2026-12-16";

const application = (id: string, company: string, status: ApplicationStatus, dateApplied = "2026-12-10"): Application => ({
  id, jobId: `job-${id}`, company, position: "Developer", location: "Remote", dateApplied, status, notes: "", resumeId: "r1", resumeName: "Resume",
});
const interview = (company: string, date: string, time: string, location = ""): Interview => ({
  id: company, applicationId: "x", company, position: "Engineer", date, time, type: "Video", location, status: "Scheduled", notes: "",
});

function showLead(applications: Application[], interviews: Interview[]) {
  const [step] = getNextSteps({ today, jobs: [], applications, interviews, resumeCount: 1 });
  render(<OverviewLead step={step} today={today} applications={applications} interviews={interviews} />);
  return screen.getByRole("heading").textContent;
}

describe("OverviewLead", () => {
  it("leads with the soonest interview, its time and its meeting link", () => {
    const heading = showLead(
      [application("1", "Offerly", "Offer")],
      [interview("Later", "2026-12-18", "09:00"), interview("Northwind", "2026-12-17", "14:30", "https://meet.example.com/a")],
    );
    expect(heading).toBe("Interview with Northwind");
    expect(screen.getByText("Tomorrow")).toBeInTheDocument();
    expect(screen.getByText("2:30 PM")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join meeting" })).toHaveAttribute("href", "https://meet.example.com/a");
  });

  it("offers no meeting link for a place or an unsafe address", () => {
    showLead([], [interview("Northwind", today, "14:30", "javascript:alert(1)")]);
    expect(screen.queryByRole("link", { name: "Join meeting" })).not.toBeInTheDocument();
  });

  it("shows how long a follow-up has waited", () => {
    expect(showLead([application("1", "Fieldstone", "Applied", "2026-11-30")], [])).toBe("Follow up with Fieldstone");
    expect(screen.getByText("16 days")).toBeInTheDocument();
  });

  it("stays calm when nothing is due, and names a later interview", () => {
    expect(showLead([application("1", "Fieldstone", "Interview")], [interview("Juniper", "2026-12-22", "14:00")])).toBe("Nothing needs you today");
    expect(screen.getByText(/Your next interview is with/)).toHaveTextContent("Your next interview is with Juniper at 2:00 PM.");
    expect(screen.getByText("Dec 22")).toBeInTheDocument();
  });

  it("says so when no interview is coming up", () => {
    expect(showLead([], [])).toBe("Nothing needs you today");
    expect(screen.getByText("No interviews coming up.")).toBeInTheDocument();
  });
});

describe("StageTrack", () => {
  it("shows two companies of a crowded stage, then how many more", () => {
    render(<StageTrack applications={["Ash", "Birch", "Cedar", "Dogwood"].map((company, index) => application(String(index), company, "Applied"))} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/applications?status=Applied");
    expect(links[0]).toHaveTextContent("4AppliedAshBirch+2");
  });
});
