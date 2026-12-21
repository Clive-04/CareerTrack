import { afterEach, describe, expect, it, vi } from "vitest";
import { getJobs } from "@/lib/api";
import { createDemoData, demoRequest, resetDemo, startDemo } from "@/lib/demo";

type Row = { id: string; [key: string]: unknown };
const get = (path: string) => demoRequest<Row[]>("GET", path);
const send = (method: string, path: string, body?: object) => demoRequest<Row>(method, path, body && JSON.stringify(body));

afterEach(() => {
  resetDemo();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("demo", () => {
  it("answers API calls in the browser without fetch", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    startDemo();
    expect(await getJobs("demo")).toHaveLength(6);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("puts an interview later today, and dates stay relative to today", () => {
    const now = new Date("2026-12-21T10:15:00");
    const data = createDemoData(now);
    expect(data.interviews[0].scheduled_at).toBe("2026-12-21T13:00:00");
    expect(data.applications.find((item) => item.status === "APPLIED")?.date_applied).toBe("2026-12-05");
    expect(createDemoData(new Date("2026-12-21T22:10:00")).interviews[0].scheduled_at).toBe("2026-12-21T23:30:00");
  });

  it("lists jobs newest first, as the backend does", async () => {
    const added = await send("POST", "/jobs", { company: "Acme", position: "Developer" });
    expect((await get("/jobs"))[0].id).toBe(added.id);
  });

  it("forgets a deleted resume in applications, and its scores go out of date", async () => {
    await demoRequest("DELETE", "/resumes/demo-resume-0");
    expect((await get("/applications")).every((item) => item.resume_id === null)).toBe(true);
    const job = (await get("/jobs")).find((item) => item.id === "demo-job-0");
    expect(job?.latest_analysis_stale_reasons).toEqual(["The analyzed resume was deleted."]);
  });

  it("adds, edits and deletes, and a deleted job takes its application and interviews with it", async () => {
    const added = await send("POST", "/skills", { name: "Vue", category: "Frameworks", proficiency: "Beginner", years_experience: 1, notes: "" });
    expect((await get("/skills")).map((item) => item.name)).toContain("Vue");
    expect((await send("PATCH", `/skills/${added.id}`, { proficiency: "Advanced" })).proficiency).toBe("Advanced");

    await demoRequest("DELETE", "/jobs/demo-job-0");
    expect((await get("/jobs")).map((item) => item.id)).not.toContain("demo-job-0");
    expect((await get("/applications")).map((item) => item.job_id)).not.toContain("demo-job-0");
    expect((await get("/interviews")).map((item) => item.application_id)).not.toContain("demo-app-0");
    await expect(get("/jobs/demo-job-0/analyses")).rejects.toThrow("Not found.");
  });

  it("returns a labeled sample comparison and shows it on the job", async () => {
    const result = await send("POST", "/jobs/demo-job-4/analyze", { resume_id: "demo-resume-0", resume_text: "", skills_context: "", job_description: "" });
    expect(result.model).toBe("sample");
    const job = (await get("/jobs")).find((item) => item.id === "demo-job-4");
    expect(job?.latest_analysis_score).toBe(result.score);

    await demoRequest("DELETE", `/jobs/demo-job-4/analyses/${result.id}`);
    expect((await get("/jobs")).find((item) => item.id === "demo-job-4")?.latest_analysis_score).toBeNull();
  });

  it("marks a comparison out of date when the job description changes", async () => {
    const job = await send("PATCH", "/jobs/demo-job-0", { description: "A new description" });
    expect(job.latest_analysis_is_stale).toBe(true);
  });

  it("says so for anything the demo cannot do", async () => {
    await expect(send("POST", "/auth/register", {})).rejects.toThrow("This isn't available in the demo.");
  });

  it("starts again from the sample data", async () => {
    await demoRequest("DELETE", "/skills/demo-skill-0");
    resetDemo();
    expect(await get("/skills")).toHaveLength(9);
  });
});
