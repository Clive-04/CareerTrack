import { expect, test, type Page, type Route } from "@playwright/test";

const user = {
  id: "user-1",
  email: "clive@example.com",
  first_name: "Clive",
  last_name: "Tester",
};

const jobDescription = "Build accessible web interfaces for customers using React and TypeScript. Collaborate with designers and backend engineers to deliver reliable features, review code, document decisions, and improve automated tests. The role requires clear communication, responsive design experience, version control knowledge, API integration skills, practical debugging, and careful attention to usability, performance, security, and maintainable frontend architecture.";

async function mockCareerTrackApi(page: Page) {
  let authenticated = false;
  const session = { user, csrf_token: "e2e-csrf-token" };
  const handleApiRoute = async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api-test/, "");
    const method = request.method();
    const corsHeaders = {
      "Access-Control-Allow-Headers": "Authorization, Content-Type, X-CSRF-Token",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Origin": "http://localhost:3000",
      "Access-Control-Allow-Credentials": "true",
    };
    const fulfillJson = (json: unknown, status = 200) => route.fulfill({
      status,
      contentType: "application/json",
      headers: corsHeaders,
      body: JSON.stringify(json),
    });

    if (method === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    if (method === "POST" && path === "/auth/login") {
      authenticated = true;
      await fulfillJson(session);
      return;
    }

    if (method === "POST" && path === "/auth/register") {
      await fulfillJson(user, 201);
      return;
    }

    if (method === "GET" && path === "/auth/me") {
      await fulfillJson(authenticated ? session : { detail: "Authentication required" }, authenticated ? 200 : 401);
      return;
    }

    if (method === "POST" && path === "/auth/logout") {
      authenticated = false;
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    if (method === "GET" && path === "/jobs") {
      await fulfillJson([{
          id: "job-1",
          company: "Example Company",
          position: "Frontend Developer",
          location: "Remote",
          employment_type: "Full-time",
          job_url: null,
          description: jobDescription,
          salary_min: 50_000,
          salary_max: 70_000,
          created_at: "2026-11-01T08:00:00Z",
          latest_analysis_score: 88,
          latest_analysis_resume_id: "resume-1",
          latest_analysis_created_at: "2026-11-02T08:00:00Z",
          latest_analysis_is_stale: false,
          latest_analysis_stale_reasons: [],
        }]);
      return;
    }

    if (method === "GET" && path === "/resumes") {
      await fulfillJson([{
          id: "resume-1",
          extraction_status: "ready",
          has_file: true,
          name: "Frontend Resume",
          target_role: "Frontend Developer",
          file_name: "resume.pdf",
          skills: ["React", "TypeScript"],
          notes: "",
          is_default: true,
          created_at: "2026-11-01T08:00:00Z",
          updated_at: "2026-11-02T08:00:00Z",
        }]);
      return;
    }

    if (method === "GET" && path === "/applications") {
      await fulfillJson([{
          id: "application-1",
          job_id: "job-1",
          resume_id: "resume-1",
          status: "INTERVIEW",
          date_applied: "2026-11-03",
          notes: "Submitted online",
        }]);
      return;
    }

    if (method === "GET" && path === "/jobs/job-1/analyses") {
      await fulfillJson([]);
      return;
    }

    if (method === "POST" && path === "/jobs/job-1/analysis-preview") {
      await fulfillJson({
        resume_text: "Frontend developer with React and TypeScript experience building accessible interfaces and integrating reliable APIs for customer-facing products.",
        skills_context: "- React (category: Frameworks; proficiency: Advanced; experience: 3 years; notes: Built reusable accessible components.)",
        job_description: jobDescription,
      });
      return;
    }

    if (method === "GET" && ["/interviews", "/skills"].includes(path)) {
      await fulfillJson([]);
      return;
    }

    await fulfillJson({ detail: `Unhandled E2E API request: ${method} ${path}` }, 404);
  };

  await page.route("**/api-test/**", handleApiRoute);
  await page.route("http://localhost:8000/**", handleApiRoute);
  await page.route("http://127.0.0.1:8000/**", handleApiRoute);
}

const TAB_BAR_LINKS = ["Overview", "Jobs", "Applications", "Interviews"];

// The Next.js development indicator floats over the bottom tab bar on phones.
// It does not exist in production builds, so hide it during tests.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = "nextjs-portal { display: none !important; }";
      document.head.append(style);
    });
  });
});

function isPhone(page: Page) {
  return (page.viewportSize()?.width ?? 1280) < 768;
}

async function followWorkspaceLink(page: Page, name: string) {
  const nav = page.getByRole("navigation", { name: "Workspace" });
  if (isPhone(page) && !TAB_BAR_LINKS.includes(name)) {
    await nav.getByRole("link", { name: "Materials", exact: true }).click();
    if (name === "Skills") {
      await page.getByRole("navigation", { name: "Materials sections" }).getByRole("link", { name: /Skills/ }).click();
    }
    return;
  }
  await nav.getByRole("link", { name, exact: true }).click();
}

async function openAccountMenu(page: Page, name = "Clive Tester") {
  await page.getByRole("button", { name: `Account: ${name}` }).click();
  return page.getByRole("menu", { name: `Account: ${name}` });
}

async function openDelete(page: Page) {
  await page.getByRole("button", { name: /^More actions for/ }).first().click();
  await page.getByRole("menuitem", { name: "Delete application" }).click();
}

async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill("clive@example.com");
  await page.getByLabel("Password", { exact: true }).fill("correct-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("moves the landing example from Saved to Offer, and replays it", async ({ page }) => {
  await page.goto("/");
  const track = page.getByRole("list", { name: "Example: Spotify moves from Saved to Offer" });
  await expect(track.getByRole("listitem")).toHaveCount(6);
  const token = page.locator(".landing-token");
  await expect(token).toHaveAttribute("data-won", "true", { timeout: 8000 });
  const replay = page.getByRole("button", { name: "Replay example" });
  await replay.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  // The card is white, so its focus ring must not be the white one used on pine.
  expect(await replay.evaluate((button) => getComputedStyle(button).outlineColor)).toBe("rgb(21, 56, 44)");
  await replay.click();
  await expect(token).toHaveAttribute("data-won", "false");
  await expect(token).toHaveAttribute("data-won", "true", { timeout: 8000 });
});

test("shows the landing example at Offer straight away with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".landing-token")).toHaveAttribute("data-won", "true", { timeout: 1000 });
  await page.getByRole("button", { name: "Replay example" }).click();
  await expect(page.locator(".landing-token")).toHaveAttribute("data-won", "true");
});

test("runs the demo in the browser only, resets it on reload, and leaves it", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const sent: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/api-test")) sent.push(request.url()); });

  await page.getByRole("region", { name: /Organize your job search/ }).getByRole("link", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Interview with Spotify" })).toBeVisible();

  if (!isPhone(page)) {
    await followWorkspaceLink(page, "Jobs");
    const row = page.getByRole("region", { name: "Job list" }).getByRole("button", { name: /Canva/ });
    await row.click();
    await page.getByRole("button", { name: "Compare my resume" }).click();
    const dialog = page.getByRole("dialog", { name: "Resume match" });
    await dialog.getByRole("button", { name: "Review text" }).click();
    await expect(dialog).toContainText("This is the demo: nothing is sent");
    await dialog.getByLabel("I reviewed all three.").check();
    await dialog.getByRole("button", { name: "Compare" }).click();
    await expect(dialog.getByText("Sample result, not from AI")).toBeVisible();
    await dialog.getByRole("button", { name: "Close analysis" }).click();
    await expect(row).toContainText(/Resume match \d+/);

    // The sample data lives only in this page, so a reload starts it again.
    await page.reload();
    const reloaded = page.getByRole("region", { name: "Job list" }).getByRole("button", { name: /Canva/ });
    await expect(reloaded).toContainText("Not tracked");
    await expect(reloaded).not.toContainText(/Resume match \d+/);
  }

  expect(sent).toEqual([]);
  await (await openAccountMenu(page, "Demo User")).getByRole("menuitem", { name: "Exit demo" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: /Organize your job search/ })).toBeVisible();
});

test("keeps the landing page public and protects the dashboard", async ({ page }) => {
  const response = await page.goto("/");

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: /Organize your job search/ })).toBeVisible();
  const hero = page.getByRole("region", { name: /Organize your job search/ });
  await expect(hero.getByRole("link", { name: "Try the demo" })).toHaveAttribute("href", "/demo");
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  const footer = page.getByRole("navigation", { name: "Footer" });
  await expect(footer.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  await expect(page.getByRole("link", { name: "Open in the demo" })).toHaveCount(6);
  await hero.getByRole("link", { name: "Create account", exact: true }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await page.getByRole("navigation", { name: "Account mode" }).getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByRole("link", { name: "Create an account", exact: true }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.getByLabel("First name")).toBeVisible();
  await expect(page.getByLabel("Last name")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Confirm password")).toBeVisible();

  await page.getByLabel("First name").fill("Clive");
  await page.getByLabel("Last name").fill("Tester");
  await page.getByLabel("Email").fill("clive@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Correct-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Please confirm your password.", { exact: true })).toBeVisible();

  await page.getByLabel("Confirm password").fill("different-password");
  await expect(page.getByLabel("Passwords do not match", { exact: true })).toBeVisible();
  await expect(page.getByText("Passwords do not match.", { exact: true })).toBeVisible();
  await page.getByLabel("Confirm password").fill("Correct-password");
  await expect(page.getByLabel("Passwords match", { exact: true })).toBeVisible();
  await expect(page.getByText("Passwords match.", { exact: true })).toBeVisible();

  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
});

test("registers a new user through the dedicated registration page", async ({ page }) => {
  await mockCareerTrackApi(page);
  await page.goto("/register");

  await page.getByLabel("First name").fill("Clive");
  await page.getByLabel("Last name").fill("Tester");
  await page.getByLabel("Email").fill("clive@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Correct-password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByLabel("Confirm password").fill("Correct-password");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
});

test("navigates every workspace page without horizontal overflow", async ({ page }) => {
  await mockCareerTrackApi(page);
  await signIn(page);

  const pages = [
    ["Jobs", "/jobs", "Jobs"],
    ["Applications", "/applications", "Applications"],
    ["Interviews", "/interviews", "Interviews"],
    ["Resumes", "/resumes", "Resumes"],
    ["Skills", "/skills", "Skills"],
    ["Overview", "/dashboard", "Overview"],
  ] as const;

  for (const [link, path, heading] of pages) {
    await followWorkspaceLink(page, link);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
    const currentControl = isPhone(page) && !TAB_BAR_LINKS.includes(link)
      ? page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Materials", exact: true })
      : page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: link, exact: true });
    await expect(currentControl).toHaveAttribute("aria-current", "page");
    await expect.poll(() => page.evaluate(() =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    )).toBe(true);
  }

  await page.goto("/jobs?new=1");
  await expect(page.getByRole("dialog", { name: "Add job" })).toBeVisible();
  await expect(page).toHaveURL(/\/jobs$/);

  await page.goto("/applications?job=job-1&resume=resume-1");
  const applicationDialog = page.getByRole("dialog", { name: "Track application" });
  await expect(applicationDialog).toBeVisible();
  await expect(applicationDialog.getByLabel("Job")).toHaveValue("job-1");
  await expect(applicationDialog.getByLabel("Resume used")).toHaveValue("resume-1");
  await expect(page).toHaveURL(/\/applications$/);
});

test("shows every application status faithfully", async ({ page }) => {
  await mockCareerTrackApi(page);
  await signIn(page);
  await followWorkspaceLink(page, "Applications");

  // The mocked application is INTERVIEW; it must not be collapsed or renamed.
  const row = page.getByRole("article", { name: "Frontend Developer" });
  await expect(row.locator(".career-track i[data-passed='true']")).toHaveCount(4);
  const statusSelect = row.getByLabel(/Status for Frontend Developer/);
  await expect(statusSelect).toHaveValue("Interview");
  await expect(statusSelect.locator("option")).toHaveText([
    "Saved", "Applied", "Assessment", "Interview", "Final interview", "Offer", "Rejected", "Withdrawn",
  ]);
});

test("keeps keyboard focus inside dialogs and menus", async ({ page }) => {
  await mockCareerTrackApi(page);
  await signIn(page);
  await followWorkspaceLink(page, "Jobs");

  await page.getByRole("button", { name: "Add job" }).click();
  const jobDialog = page.getByRole("dialog", { name: "Add job" });
  await expect(jobDialog.getByLabel("Company")).toBeFocused();
  for (let index = 0; index < 25; index += 1) {
    await page.keyboard.press("Tab");
    const focusInside = await jobDialog.evaluate((dialog) => dialog.contains(document.activeElement));
    expect(focusInside).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(jobDialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Add job" })).toBeFocused();

  await page.getByRole("button", { name: /Frontend Developer/ }).first().click();
  const menuButton = page.getByRole("button", { name: "More actions for Frontend Developer at Example Company" });
  await menuButton.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "More actions for Frontend Developer at Example Company" });
  await expect(menu.getByRole("menuitem", { name: "Past comparisons" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem", { name: "Delete job" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(menuButton).toBeFocused();
});

test("compares a resume with a job in a modal that fits the screen", async ({ page }) => {
  await mockCareerTrackApi(page);
  const saved = {
    id: "analysis-1", job_id: "job-1", resume_id: "resume-1", resume_name: "Frontend Resume", job_title: "Frontend Developer", company: "Example Company", model: "test", created_at: "2026-12-13T08:00:00Z", score: 72,
    summary: "Strong on React, TypeScript, and testing. ".repeat(8).trim(),
    matches: Array.from({ length: 12 }, (_, index) => ({ requirement: `Requirement ${index + 1} with a longer description of what the role needs`, evidence: `Evidence ${index + 1}` })),
    gaps: ["GraphQL"], suggestions: ["Name the shared components you built."],
  };
  let finish = () => {};
  const waiting = new Promise<void>((resolve) => { finish = resolve; });
  const headers = { "Access-Control-Allow-Origin": "http://localhost:3000", "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "Authorization, Content-Type, X-CSRF-Token" };
  await page.route("**/jobs/job-1/analyze", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await waiting;
    await route.fulfill({ json: saved, headers });
  });
  await signIn(page);
  await followWorkspaceLink(page, "Jobs");
  await page.getByRole("button", { name: /Frontend Developer/ }).first().click();
  await page.getByRole("button", { name: isPhone(page) ? "Compare" : "Compare again", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Resume match" });
  const expectFits = async () => {
    await expect.poll(() => dialog.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return element.matches(":modal") && box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth && element.scrollWidth <= element.clientWidth;
    })).toBe(true);
  };

  await expectFits();
  await dialog.getByRole("button", { name: "Review text" }).click();
  await expect(dialog.getByRole("region", { name: "Review what will be sent" })).toBeFocused();
  await dialog.locator("summary", { hasText: "Skills" }).click();
  await expect(dialog.getByLabel("Selected skills context")).toHaveValue(/React/);
  await dialog.locator("summary", { hasText: "Job requirements" }).click();
  await expect(dialog.getByLabel("Job requirements")).toHaveValue(/accessible web interfaces/);
  await expect(dialog.getByLabel("Selected skills context")).toBeHidden();
  await expectFits();
  await expect(dialog.getByRole("button", { name: "Compare" })).toBeDisabled();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Compare" }).click();

  await expect(dialog.getByText("0:01")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expectFits();
  finish();

  await expect(dialog.getByRole("region", { name: "Result: 72 out of 100" })).toBeFocused();
  await expectFits();
  await expect(dialog.getByRole("button", { name: "Track application" })).toBeInViewport();
  await expect(dialog.getByText("“Evidence 1”")).toBeHidden();
  await dialog.getByText(/^Requirement 1 /).click();
  await expect(dialog.getByText("“Evidence 1”")).toBeVisible();

  await dialog.getByRole("button", { name: "History" }).click();
  await expectFits();
  await dialog.getByRole("button", { name: /^Delete the comparison/ }).click();
  await expect(page.getByRole("alertdialog")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("signs in, loads dashboard data, and confirms logout", async ({ page }) => {
  await mockCareerTrackApi(page);
  await signIn(page);

  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Interview.*Example Company/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Next steps" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your applications" })).toBeVisible();

  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);

  await followWorkspaceLink(page, "Jobs");
  await page.getByRole("button", { name: "Add job" }).click();
  const jobDialog = page.getByRole("dialog", { name: "Add job" });
  await expect(jobDialog).toBeVisible();

  // A native modal sits above everything, the sticky menu bar included.
  expect(await jobDialog.evaluate((element) => element.matches(":modal"))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(jobDialog).toBeHidden();

  const jobRow = page.getByRole("region", { name: "Job list" }).getByRole("button", { name: /Frontend Developer/ });
  await expect(jobRow).toContainText("Resume match 88");
  await jobRow.click();
  await page.getByRole("button", { name: /^Compare( again)?$/ }).click();
  const analysisDialog = page.getByRole("dialog", { name: "Resume match" });
  await expect(analysisDialog).toBeVisible();
  await analysisDialog.getByRole("button", { name: "Close analysis" }).click();
  await expect(analysisDialog).toBeHidden();

  await followWorkspaceLink(page, "Interviews");
  await expect(page.getByRole("list", { name: "Ready to schedule" })).toBeVisible();
  await page.getByRole("button", { name: "Schedule interview with Example Company" }).click();
  const interviewDialog = page.getByRole("dialog", { name: "Schedule interview" });
  await expect(interviewDialog.getByLabel("Application")).toHaveValue("application-1");
  await page.keyboard.press("Escape");
  await expect(interviewDialog).toBeHidden();

  await (await openAccountMenu(page)).getByRole("menuitem", { name: "Log out" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Log out of CareerTrack?" });
  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();

  await (await openAccountMenu(page)).getByRole("menuitem", { name: "Log out" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Log out" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: /Organize your job search/ })).toBeVisible();
});

test("changes the page color and slides in the direction of the menu", async ({ page }) => {
  await mockCareerTrackApi(page);
  await signIn(page);

  // Records the page transitions that run, and which way they slide.
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      transition.ready.then(() => {
        const names = document.getAnimations().map((animation) => (animation as CSSAnimation).animationName);
        if (names.includes("app-page-in")) seen.push(document.documentElement.style.getPropertyValue("--dir"));
      }, () => {});
      return transition;
    };
  });
  const slides = () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  const band = page.locator(".app-band");

  await expect(band).toHaveCSS("background-color", "rgb(21, 56, 44)");
  await followWorkspaceLink(page, "Applications");
  await expect(band).toHaveCSS("background-color", "rgb(243, 201, 91)");
  await expect.poll(slides).toEqual(["1"]);
  await followWorkspaceLink(page, "Jobs");
  await expect(band).toHaveCSS("background-color", "rgb(30, 51, 105)");
  await expect.poll(slides).toEqual(["1", "-1"]);
});

test("turns all motion off for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockCareerTrackApi(page);
  await signIn(page);
  await followWorkspaceLink(page, "Applications");
  const dot = page.locator(".app-stage-line i").first();
  await expect(dot).toBeVisible();
  const still = await dot.evaluate((element) => {
    const { animationDuration, animationDelay } = getComputedStyle(element);
    return [animationDuration, animationDelay].map(parseFloat);
  });
  expect(Math.max(...still)).toBeLessThan(0.001);

  // Probe the page transition itself: nothing may move in it.
  const moving = await page.evaluate(async () => {
    const transition = document.startViewTransition(() => {});
    await transition.ready;
    return document.getAnimations().filter((animation) => (animation as CSSAnimation).animationName).length;
  });
  expect(moving).toBe(0);
});

const apiHeaders = { "Access-Control-Allow-Origin": "http://localhost:3000", "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "Authorization, Content-Type, X-CSRF-Token", "Access-Control-Allow-Methods": "GET, PATCH, DELETE, OPTIONS" };

/** Answers one method on one path; everything else goes to the shared mock. */
async function mockRequest(page: Page, method: string, path: string, response: { status?: number; json?: unknown }) {
  await page.route(`**/api-test${path}`, (route) => route.request().method() === method
    ? route.fulfill({ ...response, headers: apiHeaders })
    : route.fallback());
}

const bodyOverflow = (page: Page) => page.evaluate(() => getComputedStyle(document.body).overflowY);

test("filters applications from the stage line", async ({ page }) => {
  await mockCareerTrackApi(page);
  const job = { location: "Remote", employment_type: "Full-time", job_url: null, description: jobDescription, salary_min: null, salary_max: null, created_at: "2026-11-01T08:00:00Z", latest_analysis_score: null, latest_analysis_resume_id: null, latest_analysis_created_at: null, latest_analysis_is_stale: false, latest_analysis_stale_reasons: [] };
  await mockRequest(page, "GET", "/jobs", { json: [{ ...job, id: "job-1", company: "Example Company", position: "Frontend Developer" }, { ...job, id: "job-2", company: "Second Company", position: "UI Engineer" }] });
  await mockRequest(page, "GET", "/applications", { json: ["INTERVIEW", "APPLIED"].map((status, index) => ({ id: `application-${index + 1}`, job_id: `job-${index + 1}`, resume_id: "resume-1", status, date_applied: "2026-11-03", notes: "" })) });
  await signIn(page);
  await followWorkspaceLink(page, "Applications");

  const stages = page.getByRole("list", { name: "Filter by stage" });
  await expect(stages.getByRole("button", { name: "Offer: 0" })).toBeDisabled();
  const interview = stages.getByRole("button", { name: "Interview: 1", exact: true });
  await interview.click();
  await expect(interview).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 of 2")).toBeVisible();
  await expect(page.locator("main").getByText("Example Company").first()).toBeVisible();
  await expect(page.locator("main").getByText("Second Company").first()).toBeHidden();
  await interview.click();
  await expect(interview).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("main").getByText("Second Company").first()).toBeVisible();
});

test("cannot close a form while it saves, and sends one delete", async ({ page }) => {
  await mockCareerTrackApi(page);
  let finish = () => {};
  const waiting = new Promise<void>((resolve) => { finish = resolve; });
  let deletes = 0;
  const headers = { "Access-Control-Allow-Origin": "http://localhost:3000", "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "Authorization, Content-Type, X-CSRF-Token", "Access-Control-Allow-Methods": "GET, PATCH, DELETE, OPTIONS" };
  await page.route("**/applications/application-1", async (route) => {
    const method = route.request().method();
    if (method === "OPTIONS") return route.fallback();
    if (method === "DELETE") {
      deletes += 1;
      await new Promise((resolve) => setTimeout(resolve, 300));
      return route.fulfill({ status: 204, headers });
    }
    await waiting;
    return route.fulfill({ status: 500, json: { detail: "Sample failure" }, headers });
  });
  await signIn(page);
  await followWorkspaceLink(page, "Applications");

  await page.getByRole("button", { name: /^Edit application for/ }).click();
  const form = page.getByRole("dialog", { name: "Edit application" });
  await form.getByLabel("Notes").fill("Kept after a failure");
  await form.getByRole("button", { name: "Save changes" }).click();
  // Browsers force a close on the second Escape unless the page stops it.
  for (let press = 0; press < 3; press += 1) await page.keyboard.press("Escape");
  await expect(form).toBeVisible();
  finish();
  await expect(form.getByRole("alert")).toBeVisible();
  await expect(form.getByLabel("Notes")).toHaveValue("Kept after a failure");
  await page.keyboard.press("Escape");
  await expect(form).toBeHidden();

  await openDelete(page);
  const question = page.getByRole("alertdialog", { name: "Delete this application?" });
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
  await question.getByRole("button", { name: "Delete application" }).dblclick();
  await expect(question).toBeHidden();
  expect(deletes).toBe(1);
  await expect(page.locator("#workspace-content")).toBeFocused();
});

test("gives scrolling and focus back after nested modals", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockRequest(page, "GET", "/jobs/job-1/analyses", { json: [1, 2].map((id) => ({ id: `analysis-${id}`, job_id: "job-1", resume_id: "resume-1", resume_name: `Resume ${id}`, job_title: "Frontend Developer", company: "Example Company", model: "test", created_at: "2026-12-13T08:00:00Z", score: 72, summary: "Sample", matches: [], gaps: [], suggestions: [] })) });
  await mockRequest(page, "DELETE", "/jobs/job-1/analyses/*", { status: 204 });
  await signIn(page);
  await followWorkspaceLink(page, "Jobs");
  await page.getByRole("button", { name: /Frontend Developer/ }).first().click();
  await page.getByRole("button", { name: /^Compare( again)?$/ }).click();
  const dialog = page.getByRole("dialog", { name: "Resume match" });
  await dialog.getByRole("button", { name: "History" }).click();

  const remove = dialog.getByRole("button", { name: /^Delete the comparison/ });
  const question = page.getByRole("alertdialog");
  await remove.first().click();
  await question.getByRole("button", { name: "Delete analysis" }).click();
  await expect(question).toBeHidden();
  await expect(remove).toHaveCount(1);
  expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  expect(await bodyOverflow(page)).toBe("hidden");

  // Leaving the page removes both modals at once.
  await remove.click();
  await expect(question).toBeVisible();
  await expect(async () => {
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 500 });
  }).toPass();
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  expect(await bodyOverflow(page)).not.toBe("hidden");
});

test("shows failures where the user is looking", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockRequest(page, "PATCH", "/jobs/job-1", { status: 500, json: { detail: "Save failed" } });
  await mockRequest(page, "DELETE", "/applications/application-1", { status: 500, json: { detail: "Delete failed" } });
  await signIn(page);

  await followWorkspaceLink(page, "Applications");
  await openDelete(page);
  const question = page.getByRole("alertdialog");
  const confirm = question.getByRole("button", { name: "Delete application" });
  await confirm.click();
  await expect(question.getByRole("alert")).toBeVisible();
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  expect(await bodyOverflow(page)).not.toBe("hidden");

  await followWorkspaceLink(page, "Jobs");
  await expect(page.getByRole("heading", { level: 1, name: "Jobs" })).toBeVisible();
  await page.getByRole("button", { name: /Frontend Developer/ }).first().click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const form = page.getByRole("dialog", { name: "Edit job" });
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form.getByRole("alert")).toBeInViewport({ ratio: 1 });
});

test("does not call a failed load empty", async ({ page }) => {
  await mockCareerTrackApi(page);
  for (const path of ["/jobs", "/applications", "/interviews", "/resumes", "/skills"]) {
    await mockRequest(page, "GET", path, { status: 500, json: { detail: "Load failed" } });
  }
  await signIn(page);
  for (const name of ["Jobs", "Applications", "Interviews", "Resumes", "Skills"]) {
    await followWorkspaceLink(page, name);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.locator("main").getByRole("alert").first()).toBeVisible();
    await expect(page.locator(".app-band header p")).toHaveCount(0);
  }
});

test("keeps the main button easy to see and press", async ({ page }) => {
  await mockCareerTrackApi(page);
  await signIn(page);
  for (const name of ["Overview", "Jobs", "Applications", "Interviews", "Resumes", "Skills"]) {
    await followWorkspaceLink(page, name);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.keyboard.press("Tab"); // keyboard mode, so focus shows its ring
    const action = page.locator(".app-band-action");
    await action.focus();
    await expect(action).toHaveCSS("outline-style", "solid");
    const [ring, band] = await action.evaluate((element) => [getComputedStyle(element).outlineColor, getComputedStyle(element.closest(".app-band")!).backgroundColor]);
    expect(ring, name).not.toBe(band);
  }

  // The widest size that still gets the phone layout.
  await page.setViewportSize({ width: 767, height: 900 });
  await page.locator(".app-tabbar").getByRole("link", { name: "Jobs", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Jobs" })).toBeVisible();
  const height = async (target: ReturnType<Page["locator"]>) => (await target.boundingBox())?.height;
  expect(await height(page.locator(".app-band-action"))).toBeGreaterThanOrEqual(44);
  await page.getByRole("button", { name: /Frontend Developer/ }).first().click();
  expect(await height(page.getByRole("button", { name: "All jobs" }))).toBeGreaterThanOrEqual(44);

  await mockRequest(page, "GET", "/jobs", { json: [] });
  await mockRequest(page, "GET", "/applications", { json: [] });
  await page.goto("/applications");
  expect(await height(page.locator(".app-band").getByRole("link", { name: "Add a job" }))).toBeGreaterThanOrEqual(44);
});

const sampleJob = (id: number, company: string) => ({ id: `job-${id}`, company, position: "Frontend Developer", location: "Remote", employment_type: "Full-time", job_url: null, description: jobDescription, salary_min: null, salary_max: null, created_at: "2026-11-01T08:00:00Z", latest_analysis_score: null, latest_analysis_resume_id: null, latest_analysis_created_at: null, latest_analysis_is_stale: false, latest_analysis_stale_reasons: [] });

/** One application per status, each for its own company: Company 1, Company 2... */
async function mockApplications(page: Page, statuses: string[]) {
  await mockRequest(page, "GET", "/jobs", { json: statuses.map((_, index) => sampleJob(index + 1, `Company ${index + 1}`)) });
  await mockRequest(page, "GET", "/applications", { json: statuses.map((status, index) => ({ id: `application-${index + 1}`, job_id: `job-${index + 1}`, resume_id: "resume-1", status, date_applied: "2026-11-03", notes: "" })) });
}

test("opens Applications from an Overview stage, filtered to it", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockApplications(page, ["APPLIED", "APPLIED", "APPLIED", "OFFER", "REJECTED"]);
  await signIn(page);

  const applied = page.getByRole("link", { name: /Applied.*Company 1/ });
  await expect(applied).toContainText("+1");
  await expect(page.getByRole("link", { name: "4 open, 1 closed" })).toBeVisible();
  await applied.click();
  await expect(page.getByText("3 of 5")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(page.getByText("4 open")).toBeVisible();
  await expect(page.getByText("Closed", { exact: true })).toBeVisible();
});

test("offers search above eight applications, and a way out of a linked search", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockApplications(page, Array(8).fill("APPLIED"));
  await signIn(page);
  await page.goto("/applications?q=Company%203");
  await expect(page.getByText("1 of 8")).toBeVisible();
  await expect(page.getByLabel("Search applications")).toHaveCount(0);
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(page.getByRole("article")).toHaveCount(8);

  await mockApplications(page, [...Array(8).fill("APPLIED"), "REJECTED"]);
  await page.goto("/applications?status=Rejected");
  await expect(page.getByRole("article")).toHaveCount(9);
  const search = page.getByLabel("Search applications");
  await search.focus();
  await expect(search.locator("..")).not.toHaveCSS("box-shadow", "none");
  await expect(search).toHaveCSS("box-shadow", "none");
  await search.fill("company 2");
  await expect(page.getByRole("article")).toHaveCount(1);
});

const dayFromNow = (days: number) => {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return day.toLocaleDateString("en-CA");
};

test("opens a job from the score line and offers search above eight jobs", async ({ page }) => {
  await mockCareerTrackApi(page);
  const scored = [72, 71, 95].map((score, index) => ({ ...sampleJob(index + 1, `Company ${index + 1}`), latest_analysis_score: score, latest_analysis_is_stale: score !== 71, latest_analysis_stale_reasons: score !== 71 ? ["The job changed"] : [] }));
  await mockRequest(page, "GET", "/jobs", { json: scored });
  await signIn(page);
  await followWorkspaceLink(page, "Jobs");
  const line = page.getByRole("list", { name: "Jobs by resume match" });
  await expect(line.getByRole("button")).toHaveCount(2);
  await expect(line.getByRole("button", { name: /Company 3: 95 out of 100, out of date/ })).toBeVisible();
  await expect(page.getByLabel("Search jobs")).toHaveCount(0);
  await line.getByRole("button", { name: /^2 jobs from 71 to 72 out of 100\..*, out of date$/ }).click();
  await expect(page).toHaveURL(/id=job-1$/);
  await expect(page.locator("#job-detail-title")).toBeFocused();
  if (isPhone(page)) {
    await page.getByRole("button", { name: "All jobs" }).press("Enter");
    await expect(page.getByRole("region", { name: "Job list" }).getByRole("button", { name: /Company 1/ })).toBeFocused();
  }

  await mockRequest(page, "GET", "/jobs", { json: Array.from({ length: 9 }, (_, index) => sampleJob(index + 1, `Company ${index + 1}`)) });
  await page.goto("/jobs");
  await expect(page.getByText("Compare a resume to see where each job lands.")).toBeVisible();
  await page.getByLabel("Search jobs").fill("company 2");
  await expect(page.getByText("1 of 9")).toBeVisible();
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(page.getByText("9 saved")).toBeVisible();
});

test("shows the next interview as a ticket and keeps focus after a status change", async ({ page }) => {
  await mockCareerTrackApi(page);
  const interview = (id: number, days: number, time: string, location = "") => ({ id: `interview-${id}`, application_id: "application-1", interview_type: "VIDEO", scheduled_at: `${dayFromNow(days)}T${time}:00`, location, notes: "", status: "SCHEDULED" });
  const interviews = [interview(1, 1, "14:00", "https://meet.example.com/a"), interview(2, 2, "09:00"), interview(3, 2, "16:30"), interview(4, 12, "10:00")];
  await mockRequest(page, "GET", "/interviews", { json: interviews });
  await mockRequest(page, "PATCH", "/interviews/interview-2", { json: { ...interviews[1], status: "COMPLETED" } });
  await signIn(page);
  await followWorkspaceLink(page, "Interviews");

  const ticket = page.locator(".app-ticket");
  await expect(ticket).toContainText("Tomorrow2:00 PM");
  await expect(ticket.getByRole("link", { name: /Join meeting/ })).toHaveAttribute("href", "https://meet.example.com/a");
  const week = page.getByRole("list", { name: "Next 7 days" });
  await expect(week.getByRole("listitem")).toHaveCount(7);
  await expect(week.getByRole("listitem").nth(2)).toContainText("2 interviews");
  // Too far away for a weekday to be clear.
  const farDay = new Date(`${dayFromNow(12)}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  await expect(page.getByRole("article").last().locator("time")).toContainText(farDay);

  const status = page.getByLabel(/^Status for/).nth(1);
  await status.focus();
  await status.selectOption("Completed");
  await expect(page.getByText("Past and cancelled")).toBeVisible();
  await expect(page.locator("#workspace-content")).toBeFocused();
});

test("leaves interviews that are over out of the ticket, and keeps their links", async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${dayFromNow(0)}T17:00:00`));
  await mockCareerTrackApi(page);
  const interview = (id: number, days: number, time: string, status = "SCHEDULED") => ({ id: `interview-${id}`, application_id: "application-1", interview_type: "VIDEO", scheduled_at: `${dayFromNow(days)}T${time}:00`, location: `https://meet.example.com/${id}`, notes: "", status });
  await mockRequest(page, "GET", "/interviews", { json: [interview(1, 0, "09:00"), interview(2, 0, "18:00"), interview(3, -3, "10:00", "COMPLETED")] });
  await signIn(page);
  await expect(page.locator(".app-lead time")).toContainText("6:00 PM");
  await expect(page.locator("main")).not.toContainText("9:00 AM");
  await followWorkspaceLink(page, "Interviews");
  await expect(page.locator(".app-ticket")).toContainText("Today6:00 PM");
  await expect(page.getByText(/^Next: .* today at 6:00 PM$/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Earlier today" }).getByRole("article")).toContainText("9:00 AM");
  await page.getByText("Past and cancelled").click();
  await expect(page.getByRole("link", { name: /^Meeting link/ })).toHaveAttribute("href", "https://meet.example.com/3");
});

test("says nothing about use or dates that could not be loaded", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockApplications(page, ["INTERVIEW"]);
  await mockRequest(page, "GET", "/interviews", { status: 500, json: { detail: "Load failed" } });
  await signIn(page);
  await followWorkspaceLink(page, "Interviews");
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await expect(page.getByText(/has no interview date yet/)).toHaveCount(0);

  await mockRequest(page, "GET", "/applications", { status: 500, json: { detail: "Load failed" } });
  await page.goto("/resumes");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByText(/not used yet/i)).toHaveCount(0);
});

test("fits the lines on small screens", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockRequest(page, "GET", "/jobs", { json: [96, 100].map((score, index) => ({ ...sampleJob(index + 1, `Company ${index + 1}`), latest_analysis_score: score })) });
  await mockRequest(page, "GET", "/interviews", { json: [1, 2, 3].map((days) => ({ id: `interview-${days}`, application_id: "application-1", interview_type: "VIDEO", scheduled_at: `${dayFromNow(days)}T12:30:00`, location: "", notes: "", status: "SCHEDULED" })) });
  await mockRequest(page, "GET", "/skills", { json: ["TypeScript", "PostgreSQL"].map((name, index) => ({ id: `skill-${index}`, name, category: "Tools", proficiency: "Intermediate", years_experience: 2, notes: "" })) });
  await signIn(page);
  // Whether any of these, left to right, runs into the next one.
  const overlaps = (selector: string) => page.locator(selector).evaluateAll((items) => items.slice(1).some((item, index) => items[index].getBoundingClientRect().right > item.getBoundingClientRect().left));
  for (const width of [320, 375, 640]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/jobs");
    await expect(page.locator(".app-score-line button").first()).toBeVisible();
    expect(await overlaps(".app-score-line button"), `scores at ${width}`).toBe(false);
    await page.goto("/interviews");
    await expect(page.locator(".app-week-line small")).toHaveCount(3);
    expect(await overlaps(".app-week-line small"), `times at ${width}`).toBe(false);
    expect(await page.getByText("Today", { exact: true }).evaluate((item) => item.getBoundingClientRect().height), `day names at ${width}`).toBeLessThan(30);
    await page.goto("/skills");
    await expect(page.locator(".app-level-steps span")).toHaveCount(4);
    expect(await page.locator(".app-level-steps span").evaluateAll((items) => items.some((item) => item.getBoundingClientRect().right > item.closest("li")!.getBoundingClientRect().right)), `levels at ${width}`).toBe(false);
    expect(await page.getByRole("heading", { name: "PostgreSQL" }).evaluate((item) => item.getBoundingClientRect().height), `names at ${width}`).toBeLessThan(30);
  }
});

test("shows where resumes were used and filters skills by level", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockApplications(page, ["APPLIED", "APPLIED", "APPLIED", "APPLIED"]);
  const skill = (id: number, proficiency: string) => ({ id: `skill-${id}`, name: `Skill ${id}`, category: "Tools", proficiency, years_experience: id, notes: "" });
  await mockRequest(page, "GET", "/skills", { json: [skill(1, "Advanced"), skill(2, "Advanced"), skill(3, "Beginner")] });
  await mockRequest(page, "DELETE", "/skills/skill-1", { status: 500, json: { detail: "Delete failed" } });
  await signIn(page);
  await followWorkspaceLink(page, "Resumes");
  await expect(page.getByRole("list", { name: "Where each resume was used" })).toContainText("+2");

  await followWorkspaceLink(page, "Skills");
  const advanced = page.getByRole("button", { name: "Advanced: 2" });
  await advanced.click();
  await expect(advanced).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("2 of 3")).toBeVisible();
  await expect(page.getByRole("button", { name: "Expert: 0" })).toBeDisabled();
  await advanced.click();
  await expect(page.getByText("3 skills")).toBeVisible();

  // Clearing a level that has just become empty turns its button off.
  await mockRequest(page, "DELETE", "/skills/skill-3", { status: 204 });
  await page.getByRole("button", { name: "Beginner: 1" }).click();
  await page.getByRole("button", { name: "More actions for Skill 3" }).click();
  await page.getByRole("menuitem", { name: "Delete skill" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete skill" }).click();
  await page.getByRole("button", { name: "Beginner: 0" }).press("Enter");
  await expect(page.locator("#workspace-content")).toBeFocused();

  // A row that could not be deleted comes back.
  await page.getByRole("button", { name: "More actions for Skill 1" }).click();
  await page.getByRole("menuitem", { name: "Delete skill" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete skill" }).click();
  await expect(page.locator("main").getByRole("alert")).toHaveText("Delete failed");
  await expect(page.getByRole("heading", { name: "Skill 1" })).toBeVisible();
  await expect(page.locator(".app-item-leaving")).toHaveCount(0);
});

test("shows a failed load on Overview instead of advice", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockRequest(page, "GET", "/jobs", { status: 500, json: { detail: "Load failed" } });
  await signIn(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText("Load failed");
  await expect(page.getByText("Start with your first role")).toHaveCount(0);
  await expect(page.getByText("Nothing needs you today")).toHaveCount(0);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`shows what changed in the list (motion: ${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await mockCareerTrackApi(page);
    await mockApplications(page, ["APPLIED", "INTERVIEW"]);
    await mockRequest(page, "PATCH", "/applications/application-1", { json: { id: "application-1", job_id: "job-1", resume_id: "resume-1", status: "OFFER", date_applied: "2026-11-03", notes: "" } });
    await mockRequest(page, "DELETE", "/applications/application-1", { status: 204 });
    await signIn(page);
    await followWorkspaceLink(page, "Applications");
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();

    // Every motion that runs in the list, with how long it takes.
    await page.evaluate(() => {
      const moves: [string, number][] = [];
      Object.assign(window, { moves });
      const note = (name: string, event: Event) => moves.push([name, Math.max(...getComputedStyle(event.target as Element)[name.startsWith("app-") ? "animationDuration" : "transitionDuration"].split(",").map(parseFloat))]);
      document.addEventListener("animationstart", (event) => { if (event.animationName.startsWith("app-item-")) note(event.animationName, event); });
      document.addEventListener("transitionrun", (event) => { if (event.propertyName === "left") note("marker", event); });
    });
    const longest = (name: string) => page.evaluate((wanted) => {
      const moves = (window as unknown as { moves: [string, number][] }).moves.filter(([move]) => move === wanted);
      return moves.length ? Math.max(...moves.map(([, seconds]) => seconds)) : -1;
    }, name);
    const expectMotion = async (name: string) => {
      await expect.poll(() => longest(name)).toBeGreaterThanOrEqual(0);
      if (reducedMotion === "reduce") expect(await longest(name)).toBeLessThan(0.001);
      else expect(await longest(name)).toBeGreaterThan(0.2);
    };

    const row = page.getByRole("article").filter({ hasText: "Company 1" });
    await row.getByLabel(/^Status for/).selectOption("Offer");
    await expect(row.locator(".career-track i[data-passed='true']")).toHaveCount(6);
    await expectMotion("marker");

    await row.getByRole("button", { name: /^Edit application for/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expectMotion("app-item-saved");

    await row.getByRole("button", { name: /^More actions for/ }).click();
    await page.getByRole("menuitem", { name: "Delete application" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete application" }).click();
    await expect(row).toHaveCount(0);
    await expectMotion("app-item-leaving");
    await expect(page.locator("#workspace-content")).toBeFocused();
    await expect(page.getByRole("article")).toHaveCount(1);
  });
}

test("keeps focus and the Closed section while the list changes", async ({ page }) => {
  await mockCareerTrackApi(page);
  await mockApplications(page, ["APPLIED", "REJECTED"]);
  let status = "INTERVIEW";
  await page.route("**/api-test/applications/application-1", async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    await new Promise((resolve) => setTimeout(resolve, 150));
    await route.fulfill({ json: { id: "application-1", job_id: "job-1", resume_id: "resume-1", status, date_applied: "2026-11-03", notes: "" } });
  });
  await signIn(page);
  await followWorkspaceLink(page, "Applications");

  const count = page.locator(".app-band [aria-live]");
  await expect(count).toHaveText("1 open");
  await count.evaluate((element) => element.setAttribute("data-same", ""));
  const closed = page.locator("details");
  await closed.locator("summary").click();
  await page.getByRole("button", { name: /Applied/ }).click();
  await expect(closed).toHaveCount(0);
  await expect(count).toHaveText("1 of 2");
  // Screen readers only announce changes inside an element that was already there.
  await expect(count).toHaveAttribute("data-same", "");
  await page.getByRole("button", { name: "Show all" }).press("Enter");
  await expect(page.locator("#workspace-content")).toBeFocused();
  await expect(closed).toHaveAttribute("open", "");

  const select = page.getByLabel(/^Status for .* at Company 1$/);
  await select.focus();
  await select.selectOption("Interview");
  await expect(page.getByText("Frontend Developer moved to Interview.")).toBeVisible();
  await expect(select).toBeFocused();
  status = "REJECTED";
  await select.selectOption("Rejected");
  await expect(closed.getByRole("article")).toHaveCount(2);
  await expect(page.locator("#workspace-content")).toBeFocused();
});

test("opens the demo on the page a tour band names, and nowhere else", async ({ page }) => {
  await page.goto("/");
  const jobs = page.getByRole("region", { name: "Jobs" });
  await jobs.scrollIntoViewIfNeeded();
  await jobs.getByRole("link", { name: "Open in the demo" }).click();
  await expect(page).toHaveURL(/\/jobs$/);

  await page.goto("/demo?to=https://example.com");
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/demo?to=//example.com");
  await expect(page).toHaveURL(/\/dashboard$/);
});
