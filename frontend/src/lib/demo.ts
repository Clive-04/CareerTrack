import type { ApiApplication, ApiInterview, ApiJob, ApiResume, ApiSession, ApiSkill, ResumeAnalysis } from "@/lib/api";

/**
 * The browser-only demo: sample data held in memory, answering the same paths as the backend.
 * Nothing leaves the browser. A reload starts again from the sample data.
 */

const DEMO_KEY = "careertrack.demo";
const DELAY_MS = 200;
// Plain counters, not crypto.randomUUID, which a plain-HTTP address (a phone on the local network) lacks.
let lastId = 0;
const newId = () => `demo-new-${++lastId}`;
export const SAMPLE_LABEL = "Sample result, not from AI";

export function isDemo() {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
}

export function startDemo() { window.sessionStorage.setItem(DEMO_KEY, "1"); }

/** Leaves the demo for a page outside it, such as the landing page or Create account. */
export function exitDemo(to: string) {
  window.sessionStorage.removeItem(DEMO_KEY);
  window.location.replace(to);
}

const session: ApiSession = {
  user: { id: "demo-user", email: "demo@example.com", first_name: "Demo", last_name: "User" },
  csrf_token: "demo",
};

const description = (team: string) => `About the role
Join a small ${team} team and build the web interface our customers use every day. You will turn designs into accessible pages, write tests, and work closely with backend developers on new features.

Requirements
- React and TypeScript experience
- Care for clear, fast, accessible interfaces
- Comfortable with Git, code review and automated tests
- Good written communication with designers and product managers`;

const resumeText = `Frontend developer with two years of experience building React and TypeScript apps.
Built an accessible job tracker with Next.js, Tailwind CSS and Playwright tests.
Reviews pull requests weekly and writes short design notes for the team.`;

type Db = {
  jobs: ApiJob[];
  applications: ApiApplication[];
  interviews: ApiInterview[];
  resumes: ApiResume[];
  skills: ApiSkill[];
  analyses: ResumeAnalysis[];
};

function day(now: Date, offset: number) {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("en-CA");
}

function sampleAnalysis(job: ApiJob, resume: ApiResume, score: number, createdAt: string): ResumeAnalysis {
  const requirements = (job.description ?? "").split("\n").filter((line) => line.startsWith("- ")).map((line) => line.slice(2));
  return {
    id: newId(),
    job_id: job.id,
    resume_id: resume.id,
    resume_name: resume.name,
    job_title: job.position,
    company: job.company,
    model: "sample",
    created_at: createdAt,
    score,
    summary: "In the real app, Gemini compares your resume with the job and explains the score.",
    matches: requirements.slice(0, 3).map((requirement, index) => ({
      requirement,
      evidence: resumeText.split("\n")[index] ?? resume.skills.join(", "),
    })),
    gaps: requirements.slice(3),
    suggestions: ["Name one result you are proud of, with a number.", "Mention a time you worked with designers."],
  };
}

export function createDemoData(now = new Date()): Db {
  const stamp = (offset: number) => `${day(now, offset)}T09:00:00Z`;
  const resumes: ApiResume[] = [
    ["Frontend resume", "Frontend Engineer", "frontend-resume.pdf", ["React", "TypeScript", "Tailwind CSS", "Next.js", "Playwright"]],
    ["Full-stack resume", "Full-Stack Developer", "full-stack-resume.docx", ["Python", "FastAPI", "PostgreSQL", "React"]],
  ].map(([name, role, file, skills], index) => ({
    id: `demo-resume-${index}`, extraction_status: "ready", has_file: true, name: name as string, target_role: role as string,
    file_name: file as string, skills: skills as string[], notes: "", is_default: index === 0, created_at: stamp(-40), updated_at: stamp(-9),
  }));

  // [position, company, location, team, score, stale]
  const jobs: ApiJob[] = ([
    ["Frontend Engineer", "Northwind Studio", "Remote", "design systems", 84, false],
    ["Full-Stack Developer", "Harbor Labs", "Austin, TX", "platform", 71, true],
    ["React Developer", "Fieldstone", "Remote", "product", 76, false],
    ["UI Engineer", "Juniper Health", "Remote", "patient care", 79, false],
    ["Software Engineer", "Kitebird", "Denver, CO", "growth", null, false],
    ["Web Developer", "Larkspur", "Remote", "marketing", 77, false],
  ] as const).map(([position, company, location, team, score, stale], index) => ({
    id: `demo-job-${index}`, company, position, location, employment_type: "Full-time", job_url: null,
    description: description(team), salary_min: 70000 + index * 5000, salary_max: 90000 + index * 5000, created_at: stamp(-30 + index),
    latest_analysis_score: score, latest_analysis_resume_id: score ? resumes[0].id : null,
    latest_analysis_created_at: score ? stamp(-6) : null, latest_analysis_is_stale: stale,
    latest_analysis_stale_reasons: stale ? ["The job description changed after this analysis."] : [],
  }));

  const applications: ApiApplication[] = ([
    [0, "FINAL_INTERVIEW", -13, "Referred by a friend"],
    [1, "ASSESSMENT", -6, ""],
    [2, "APPLIED", -16, ""],
    [3, "INTERVIEW", -9, ""],
    [5, "OFFER", -25, "Offer letter by Friday"],
  ] as const).map(([job, status, applied, notes], index) => ({
    id: `demo-app-${index}`, job_id: jobs[job].id, resume_id: resumes[0].id, status, date_applied: day(now, applied), notes,
  }));

  // The first interview is later today, so Overview and Interviews have something to lead with.
  // Late in the evening it stays at 11:30 PM rather than moving to tomorrow.
  const later = new Date(now);
  later.setHours(later.getHours() + 3, 0, 0, 0);
  if (later.toLocaleDateString("en-CA") !== day(now, 0)) later.setTime(new Date(now).setHours(23, 30, 0, 0));
  const at = (offset: number, time: string) => `${day(now, offset)}T${time}:00`;
  const interviews: ApiInterview[] = ([
    [0, `${later.toLocaleDateString("en-CA")}T${later.toTimeString().slice(0, 5)}:00`, "Video", "https://meet.example.com/northwind", "SCHEDULED", "Bring two questions about the design system."],
    [3, at(2, "10:30"), "On-site", "Juniper Health, 4th floor", "SCHEDULED", ""],
    [0, at(-5, "10:00"), "Phone", "", "COMPLETED", "Went well; they liked the case study."],
  ] as const).map(([app, scheduledAt, type, location, status, notes], index) => ({
    id: `demo-interview-${index}`, application_id: applications[app].id, scheduled_at: scheduledAt, type,
    location, meeting_url: null, status, notes,
  }));

  const skills: ApiSkill[] = ([
    ["React", "Frameworks", "Advanced", 2], ["TypeScript", "Programming", "Advanced", 2], ["Tailwind CSS", "Frameworks", "Advanced", 2],
    ["FastAPI", "Frameworks", "Intermediate", 1], ["Python", "Programming", "Intermediate", 2], ["PostgreSQL", "Databases", "Intermediate", 1],
    ["Git", "Tools", "Advanced", 3], ["Playwright", "Tools", "Intermediate", 1], ["Figma", "Tools", "Beginner", 1],
  ] as const).map(([name, category, proficiency, years], index) => ({
    id: `demo-skill-${index}`, name, category, proficiency, years_experience: years, notes: "",
  }));

  const analyses = jobs.flatMap((job) => job.latest_analysis_score === null ? [] : [sampleAnalysis(job, resumes[0], job.latest_analysis_score, stamp(-6))]);
  return { jobs, applications, interviews, resumes, skills, analyses };
}

// Built on the first demo request, so the app outside the demo never pays for it.
let current: Db | null = null;
const data = () => (current ??= createDemoData());

/** Puts the sample data back, as a reload does. */
export function resetDemo(now?: Date) { current = createDemoData(now); }

type Collection = "jobs" | "applications" | "interviews" | "resumes" | "skills";
const COLLECTIONS: Collection[] = ["jobs", "applications", "interviews", "resumes", "skills"];

function wait(signal?: AbortSignal | null) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, DELAY_MS);
    signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new Error("The request was cancelled.")); }, { once: true });
  });
}

function find<T extends { id: string }>(items: T[], id: string) {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new Error("Not found.");
  return item;
}

function showLatest(job: ApiJob) {
  const db = data();
  const latest = db.analyses.filter((item) => item.job_id === job.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  Object.assign(job, {
    latest_analysis_score: latest?.score ?? null,
    latest_analysis_resume_id: latest?.resume_id ?? null,
    latest_analysis_created_at: latest?.created_at ?? null,
    latest_analysis_is_stale: false,
    latest_analysis_stale_reasons: [],
  });
}

function removeApplications(ids: string[]) {
  const db = data();
  db.applications = db.applications.filter((item) => !ids.includes(item.id));
  db.interviews = db.interviews.filter((item) => !ids.includes(item.application_id));
}

function saveUpload(form: FormData, id?: string) {
  const db = data();
  const metadata = JSON.parse(String(form.get("metadata") ?? "{}"));
  const file = form.get("file");
  const fileName = file instanceof File ? file.name : undefined;
  if (metadata.is_default) db.resumes.forEach((item) => { item.is_default = false; });
  if (id) {
    const resume = find(db.resumes, id);
    Object.assign(resume, metadata, fileName ? { file_name: fileName, has_file: true } : {}, { updated_at: new Date().toISOString() });
    return resume;
  }
  const now = new Date().toISOString();
  const resume: ApiResume = {
    id: newId(), extraction_status: "ready", has_file: Boolean(fileName), name: "", target_role: "", file_name: fileName ?? "",
    skills: [], notes: "", is_default: db.resumes.length === 0, created_at: now, updated_at: now, ...metadata,
  };
  db.resumes.push(resume);
  return resume;
}

/** Answers one API request from the sample data, like the backend would. */
export async function demoRequest<T>(method: string, path: string, body?: BodyInit | null, signal?: AbortSignal | null): Promise<T> {
  await wait(signal);
  return route(method.toUpperCase(), path, body) as T;
}

function route(method: string, path: string, body?: BodyInit | null): unknown {
  const db = data();
  const input = typeof body === "string" ? JSON.parse(body) : {};
  const [, collection, id, action, actionId] = path.split("?")[0].split("/");

  if (path === "/auth/me") return session;
  if (path === "/auth/logout") { exitDemo("/"); return undefined; }

  if (collection === "jobs" && id && action) {
    const job = find(db.jobs, id);
    if (action === "analyses" && method === "GET") return db.analyses.filter((item) => item.job_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (action === "analyses" && method === "DELETE" && actionId) {
      db.analyses = db.analyses.filter((item) => item.id !== actionId);
      showLatest(job);
      return undefined;
    }
    if (action === "analysis-preview") {
      const resume = find(db.resumes, input.resume_id);
      return { resume_text: resumeText, skills_context: resume.skills.join(", "), job_description: job.description ?? "" };
    }
    if (action === "analyze") {
      const resume = find(db.resumes, input.resume_id);
      const score = 62 + ((job.company.length * 7 + resume.name.length * 3) % 30);
      const result = sampleAnalysis({ ...job, description: input.job_description ?? job.description }, resume, score, new Date().toISOString());
      db.analyses.push(result);
      showLatest(job);
      return result;
    }
  }

  if (collection === "resumes" && action === "upload" && method === "PUT") return saveUpload(body as FormData, id);
  if (collection === "resumes" && id === "upload" && method === "POST") return saveUpload(body as FormData);
  if (collection === "resumes" && action === "extract") return find(db.resumes, id);

  if (COLLECTIONS.includes(collection as Collection) && !action) {
    const items = db[collection as Collection] as { id: string }[];
    // The backend lists jobs newest first.
    if (method === "GET" && !id) return collection === "jobs" ? (items as ApiJob[]).toSorted((a, b) => b.created_at.localeCompare(a.created_at)) : items;
    if (method === "POST" && !id) {
      const now = new Date().toISOString();
      const defaults = collection === "jobs"
        ? { job_url: null, created_at: now, latest_analysis_score: null, latest_analysis_resume_id: null, latest_analysis_created_at: null, latest_analysis_is_stale: false, latest_analysis_stale_reasons: [] }
        : collection === "resumes" ? { extraction_status: "ready", has_file: false, file_name: "", skills: [], notes: "", created_at: now, updated_at: now } : {};
      if (collection === "resumes" && input.is_default) db.resumes.forEach((item) => { item.is_default = false; });
      const item = { ...defaults, ...input, id: newId() };
      items.push(item);
      return item;
    }
    if (method === "PATCH" && id) {
      const item = find(items, id);
      if (collection === "resumes" && input.is_default) db.resumes.forEach((entry) => { entry.is_default = false; });
      if (collection === "jobs") {
        const job = item as ApiJob;
        if (job.latest_analysis_score !== null && "description" in input && input.description !== job.description) {
          Object.assign(job, { latest_analysis_is_stale: true, latest_analysis_stale_reasons: ["The job description changed after this analysis."] });
        }
      }
      return Object.assign(item, input);
    }
    if (method === "DELETE" && id) {
      find(items, id);
      db[collection as Collection] = items.filter((item) => item.id !== id) as never;
      if (collection === "jobs") {
        removeApplications(db.applications.filter((item) => item.job_id === id).map((item) => item.id));
        db.analyses = db.analyses.filter((item) => item.job_id !== id);
      }
      if (collection === "applications") removeApplications([id]);
      if (collection === "resumes") {
        // Like the backend: applications and saved comparisons forget the resume, and its scores go out of date.
        db.applications.forEach((item) => { if (item.resume_id === id) item.resume_id = null; });
        db.analyses.forEach((item) => { if (item.resume_id === id) item.resume_id = null; });
        db.jobs.forEach((job) => {
          if (job.latest_analysis_resume_id === id) Object.assign(job, { latest_analysis_resume_id: null, latest_analysis_is_stale: true, latest_analysis_stale_reasons: ["The analyzed resume was deleted."] });
        });
      }
      return undefined;
    }
  }

  throw new Error("This isn't available in the demo.");
}
