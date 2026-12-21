import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ResumeAnalysisDialog from "@/components/ResumeAnalysisDialog";
import type { Job } from "@/components/JobsProvider";
import { analyzeResume, getAnalysisHistory, previewAnalysis, type ResumeAnalysis } from "@/lib/api";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/AuthProvider", () => ({ useAuth: () => ({ token: "t" }) }));
vi.mock("@/components/ResumesProvider", () => ({
  useResumes: () => ({ resumes: [{ id: "r1", name: "Frontend Resume", hasFile: true, extractionStatus: "ready", isDefault: true }] }),
}));
vi.mock("@/lib/api", () => ({ analyzeResume: vi.fn(), previewAnalysis: vi.fn(), getAnalysisHistory: vi.fn(), deleteAnalysisHistory: vi.fn() }));

const description = "word ".repeat(60).trim();
const job = { id: "j1", position: "Frontend Developer", company: "Example", description, latestAnalysisIsStale: false, latestAnalysisStaleReasons: [] } as unknown as Job;
const saved: ResumeAnalysis = {
  id: "a1", job_id: "j1", resume_id: "r1", resume_name: "Frontend Resume", job_title: "Frontend Developer", company: "Example", model: "m",
  created_at: "2026-12-13T08:00:00Z", score: 72, summary: "Lines up well.",
  matches: [{ requirement: "React", evidence: "Built a React app" }], gaps: ["GraphQL"], suggestions: ["Name the shared components."],
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });

async function openReview() {
  render(<ResumeAnalysisDialog job={job} onClose={vi.fn()} />);
  await act(async () => fireEvent.click(button("Review text")));
}

describe("ResumeAnalysisDialog", () => {
  beforeEach(() => {
    vi.mocked(getAnalysisHistory).mockResolvedValue([]);
    vi.mocked(previewAnalysis).mockReset().mockResolvedValue({ resume_text: "Frontend developer with React and TypeScript experience.", skills_context: "React", job_description: description });
  });

  it("sends the edited text only after consent, and editing withdraws consent", async () => {
    vi.mocked(analyzeResume).mockResolvedValue(saved);
    await openReview();
    expect(button("Compare")).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(button("Compare")).toBeEnabled();
    const edited = "Edited resume text that is comfortably longer than fifty characters.";
    fireEvent.change(screen.getByLabelText("Resume text"), { target: { value: edited } });
    expect(button("Compare")).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    await act(async () => fireEvent.click(button("Compare")));
    expect(vi.mocked(analyzeResume).mock.calls[0][3].resume_text).toBe(edited);
    expect(screen.getByText("72")).toBeInTheDocument();
    expect(screen.getByText("“Built a React app”")).toBeInTheDocument();
    expect(screen.getByText("Not shown")).toBeInTheDocument();
  });

  it("names the section that breaks a length limit", async () => {
    await openReview();
    fireEvent.change(screen.getByLabelText("Resume text"), { target: { value: "short" } });
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByText(/resume needs at least 50 characters/i)).toBeInTheDocument();
    expect(button("Compare")).toBeDisabled();
  });

  it("keeps edits when going back and forward", async () => {
    await openReview();
    const edited = "Edited resume text that is comfortably longer than fifty characters.";
    fireEvent.change(screen.getByLabelText("Resume text"), { target: { value: edited } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(button("Back"));
    await act(async () => fireEvent.click(button("Review text")));
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByLabelText("Resume text")).toHaveValue(edited);
    expect(previewAnalysis).toHaveBeenCalledOnce();
  });

  it("keeps the text and asks for consent again when the comparison fails", async () => {
    vi.mocked(analyzeResume).mockRejectedValue(new Error("Gemini is busy."));
    await openReview();
    fireEvent.click(screen.getByRole("checkbox"));
    await act(async () => fireEvent.click(button("Compare")));
    expect(screen.getByRole("alert")).toHaveTextContent("Gemini is busy.");
    expect(screen.getByLabelText("Resume text")).toHaveValue("Frontend developer with React and TypeScript experience.");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("says so when the resume supports no requirement", async () => {
    vi.mocked(getAnalysisHistory).mockResolvedValue([{ ...saved, matches: [] }]);
    await act(async () => { render(<ResumeAnalysisDialog job={job} initialView="history" onClose={vi.fn()} />); });
    fireEvent.click(button(/^View/));
    expect(screen.getByText("No requirement was clearly supported by the resume text.")).toBeInTheDocument();
  });

  it("locks closing and shows elapsed time while comparing", async () => {
    vi.mocked(analyzeResume).mockReturnValue(new Promise(() => {}));
    await openReview();
    fireEvent.click(screen.getByRole("checkbox"));
    vi.useFakeTimers();
    try {
      await act(async () => fireEvent.click(button("Compare")));
      expect(button("Close analysis")).toBeDisabled();
      act(() => { vi.advanceTimersByTime(65_000); });
      expect(screen.getByText("1:05")).toBeInTheDocument();
    } finally { vi.useRealTimers(); }
  });

  it("returns from a saved result to history", async () => {
    vi.mocked(getAnalysisHistory).mockResolvedValue([saved]);
    await act(async () => { render(<ResumeAnalysisDialog job={job} initialView="history" onClose={vi.fn()} />); });
    fireEvent.click(button(/^View/));
    expect(screen.getByText("React")).toBeInTheDocument();
    fireEvent.click(button("Back"));
    expect(button(/^View/)).toBeInTheDocument();
    expect(button(/^Delete the comparison for Frontend Resume/)).toBeInTheDocument();
  });

  it("tells the page once, after the modal has closed", async () => {
    const onClose = vi.fn();
    render(<ResumeAnalysisDialog job={job} onClose={onClose} />);
    fireEvent.click(button("Close analysis"));
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => {});
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
