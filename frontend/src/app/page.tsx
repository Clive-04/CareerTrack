"use client";

import Link from "next/link";
import { useEffect, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LogIn, Plus } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { StatusChip } from "@/components/CareerTrack";
import { CobaltOrbitArt, EditorialBackdrop, PineCompassArt } from "@/components/EditorialArt";
import { ScrollProgressBar, ScrollReveal } from "@/components/ScrollReveal";
import type { ApplicationStatus } from "@/lib/applicationStatus";

const exampleApplications: {
  position: string;
  company: string;
  initial: string;
  status: ApplicationStatus;
  score: string;
  note: string;
}[] = [
  {
    position: "Frontend Engineer",
    company: "Example Studio",
    initial: "E",
    status: "Final interview",
    score: "84%",
    note: "Panel on Thursday, 10:00",
  },
  {
    position: "Full-Stack Developer",
    company: "Sample Systems",
    initial: "S",
    status: "Assessment",
    score: "78%",
    note: "Take-home due Friday",
  },
  {
    position: "UI Developer",
    company: "Demo Labs",
    initial: "D",
    status: "Applied",
    score: "72%",
    note: "Follow-up reminder ready",
  },
];

const bentoPillars = [
  {
    bg: "bg-[#15382c] text-[#f7f4ec]",
    sub: "text-[#b7d3c6]",
    eyebrow: "8-stage pipeline",
    eyebrowColor: "text-[#f3c95b]",
    title: "Every stage, clearly tracked.",
    description:
      "Move roles from Saved through Applied, Assessment, Interview, Final interview, and Offer with crisp progress bars and zero clutter.",
  },
  {
    bg: "bg-[#1e3369] text-white",
    sub: "text-[#c3d2f7]",
    eyebrow: "AI resume match",
    eyebrowColor: "text-[#6ee7b7]",
    title: "Evidence & gaps on request.",
    description:
      "Compare your PDF or DOCX resume against any saved job with explicit review, consent, and saved match history.",
  },
  {
    bg: "bg-[#f3c95b] text-[#171614]",
    sub: "text-[#4c3d12]",
    eyebrow: "Next steps",
    eyebrowColor: "text-[#171614]",
    title: "Never miss a follow-up.",
    description:
      "Upcoming interviews, stale resume matches, and 14-day nudges surface right on your Overview Bento before you dig.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) router.replace("/dashboard");
  }, [isLoading, router, user]);

  if (user) {
    return (
      <main className="app-shell flex min-h-screen items-center justify-center p-6">
        <div role="status" className="app-loading-state">
          <span className="app-spinner" aria-hidden="true" />
          Opening your workspace…
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell min-h-screen">
      <ScrollProgressBar />
      <EditorialBackdrop variant="landing" />
      <a href="#landing-content" className="app-skip-link">Skip to main content</a>

      <header className="sticky top-0 z-30 border-b border-[#dfd9ca] bg-[#f3f0e8]/92 backdrop-blur-md">
        <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5" aria-label="CareerTrack home">
            <span className="font-display flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#15382c] text-lg font-bold text-[#f7f4ec] transition-transform duration-300 group-hover:-rotate-6">
              C
            </span>
            <span className="font-display text-xl font-bold text-[#171614]">CareerTrack</span>
          </Link>
          <nav aria-label="Account" className="flex items-center gap-2.5">
            <Link href="/login" className="app-auth-secondary !min-h-10 !px-4 !text-sm">
              <LogIn size={14} aria-hidden="true" />
              Sign in
            </Link>
            <Link href="/register" aria-label="Create account" className="app-auth-cta group !min-h-10 !px-4 !text-sm">
              Create account
              <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="landing-content" tabIndex={-1} className="relative z-10 outline-none">
        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-center lg:py-20">
          <div className="app-hero-enter" style={{ "--i": 0 } as CSSProperties}>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#b7e4ca] bg-[#e8f5ee] px-3.5 py-1 text-xs font-semibold text-[#15382c]">
              Personal job-search studio
            </span>
            <h1 className="font-display mt-5 max-w-xl text-[2.625rem] leading-[1.06] text-[#171614] sm:text-[3.5rem]">
              Organize your job search, <em className="font-normal text-[#5e5a52]">in focus.</em>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-[#5e5a52]">
              A calm, private editorial workspace for the roles you’re pursuing, your 8-stage applications, your resumes, and your upcoming interviews.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="app-auth-cta group !min-h-12 !px-6">
                <Plus size={16} aria-hidden="true" />
                Create a free account
                <ArrowRight size={15} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link href="/login" className="app-auth-secondary !min-h-12 !px-6">
                <LogIn size={15} aria-hidden="true" />
                Sign in
              </Link>
            </div>
          </div>

          {/* Editorial Bento Preview Collage */}
          <figure className="app-hero-enter grid grid-cols-1 gap-4 sm:grid-cols-12" style={{ "--i": 1 } as CSSProperties}>
            <div className="app-bento relative overflow-hidden bg-[#15382c] p-5 text-[#f7f4ec] sm:col-span-7" style={{ "--b": 0 } as CSSProperties}>
              <PineCompassArt />
              <p className="relative text-xs font-semibold text-[#f3c95b]">● Tomorrow · 2:00 PM</p>
              <p className="font-display relative mt-2 text-2xl leading-tight text-white">
                Final technical interview ready.
              </p>
            </div>
            <div className="app-bento relative flex flex-col justify-between overflow-hidden bg-[#1e3369] p-5 text-white sm:col-span-5" style={{ "--b": 1 } as CSSProperties}>
              <CobaltOrbitArt />
              <p className="relative text-xs font-semibold text-[#c3d2f7]">Resume match</p>
              <p className="font-serif-tall relative my-1 text-6xl leading-none text-white">84%</p>
            </div>
            <div className="app-bento border border-[#dfd9ca] bg-white p-4 sm:col-span-12">
              <figcaption className="mb-3 flex items-center justify-between px-1 text-xs font-semibold text-[#5e5a52]">
                <span>Active applications</span>
                <span>Example preview</span>
              </figcaption>
              <ul className="space-y-1.5">
                {exampleApplications.map((application) => (
                  <li
                    key={application.position}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f6f0] px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e8f5ee] text-sm font-bold text-[#15382c]">
                        {application.initial}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#171614]">{application.position}</p>
                        <p className="truncate text-xs text-[#5e5a52]">{application.company} · {application.note}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-xs font-bold text-[#1e3369]">{application.score}</span>
                      <StatusChip status={application.status} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        </section>

        <section aria-labelledby="features-title" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <ScrollReveal>
            <h2 id="features-title" className="font-display text-[1.875rem] leading-tight text-[#171614] sm:text-[2.25rem]">
              What you can keep track of
            </h2>
          </ScrollReveal>
          <dl className="mt-7 grid gap-5 md:grid-cols-3">
            {bentoPillars.map((pillar, index) => (
              <ScrollReveal key={pillar.eyebrow} delayMs={index * 110} className="h-full">
                <div className={`app-bento h-full p-6 ${pillar.bg}`}>
                  <p className={`text-xs font-bold ${pillar.eyebrowColor}`}>{pillar.eyebrow}</p>
                  <dt className="font-display mt-2.5 text-2xl leading-snug">{pillar.title}</dt>
                  <dd className={`mt-2.5 text-sm leading-6 ${pillar.sub}`}>{pillar.description}</dd>
                </div>
              </ScrollReveal>
            ))}
          </dl>
        </section>

        <section aria-labelledby="privacy-title" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <ScrollReveal direction="scale">
            <div className="grid gap-6 rounded-[22px] border border-[#dfd9ca] bg-white/95 p-6 shadow-[0_14px_36px_rgb(23_22_20/0.05)] backdrop-blur-sm sm:p-8 lg:grid-cols-2 lg:items-start">
              <h2 id="privacy-title" className="font-display text-[1.625rem] leading-tight text-[#171614] sm:text-[1.875rem]">
                Private to your account
              </h2>
              <div className="space-y-3 text-sm leading-6 text-[#5e5a52]">
                <p>
                  CareerTrack is a personal tracker, not a job board. Your jobs, applications, resumes, and interviews are visible only to you when you’re signed in.
                </p>
                <p>
                  Resume text is sent to Gemini only when you start an analysis. Uploaded files are stored privately and can be deleted at any time.
                </p>
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#dfd9ca] bg-[#ebe6da]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-[#5e5a52] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="font-display flex items-center gap-2 font-bold text-[#171614]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#15382c] text-xs text-[#f7f4ec]">C</span>
            CareerTrack
          </span>
          <Link href="/register" className="app-auth-cta group !min-h-10 !px-5 !text-sm">
            Create a free account
            <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
