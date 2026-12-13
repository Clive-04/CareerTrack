"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useResumes } from "@/components/ResumesProvider";
import AnalysisDeleteModal from "@/components/AnalysisDeleteModal";
import OutdatedAnalysisWarning from "@/components/OutdatedAnalysisWarning";
import type { Job } from "@/components/JobsProvider";
import { analyzeResume, previewAnalysis, getAnalysisHistory, deleteAnalysisHistory, type AnalysisPreview, type ResumeAnalysis } from "@/lib/api";
import { countWords, MAX_JOB_CHARACTERS, MIN_JOB_WORDS } from "@/lib/jobDescription";

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function lengthProblem({ resume_text, skills_context, job_description }: AnalysisPreview) {
  if (resume_text.trim().length < 50) return "The resume needs at least 50 characters.";
  if (resume_text.length > 40000) return `The resume is ${(resume_text.length - 40000).toLocaleString()} characters over its limit.`;
  if (skills_context.length > 10000) return `Skills are ${(skills_context.length - 10000).toLocaleString()} characters over their limit.`;
  if (countWords(job_description) < MIN_JOB_WORDS) return `The job requirements need at least ${MIN_JOB_WORDS} words.`;
  if (job_description.length > MAX_JOB_CHARACTERS) return `The job requirements are ${(job_description.length - MAX_JOB_CHARACTERS).toLocaleString()} characters over their limit.`;
  return "";
}

export default function ResumeAnalysisDialog({ job, onClose, onAnalysisChange, initialView = "new" }: { job: Job; onClose: () => void; onAnalysisChange?: () => void | Promise<void>; initialView?: "new" | "history" }) {
  const router = useRouter();
  const { token } = useAuth();
  const { resumes } = useResumes();
  const ready = resumes.filter((resume) => resume.hasFile && resume.extractionStatus === "ready");
  const [resumeId, setResumeId] = useState(ready.find((resume) => resume.isDefault)?.id ?? ready[0]?.id ?? "");
  const [preview, setPreview] = useState<AnalysisPreview | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<"preview" | "analysis" | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResumeAnalysis | null>(null);
  const [view, setView] = useState(initialView);
  const [history, setHistory] = useState<ResumeAnalysis[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ResumeAnalysis | null>(null);
  const [deleting, setDeleting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    getAnalysisHistory(token, job.id)
      .then((items) => { if (active) setHistory(items); })
      .catch((error) => { if (active) setHistoryError(error instanceof Error ? error.message : "Your saved comparisons could not be loaded."); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [token, job.id]);

  async function confirmDelete() {
    if (!token || !deleteTarget || pending.current) return;
    pending.current = true;
    setDeleting(true);
    setError("");
    try {
      await deleteAnalysisHistory(token, job.id, deleteTarget.id);
      setHistory((items) => items.filter((item) => item.id !== deleteTarget.id));
      if (result?.id === deleteTarget.id) setResult(null);
      setDeleteTarget(null);
      await onAnalysisChange?.();
    } catch (error) { setError(error instanceof Error ? error.message : "The comparison could not be deleted. Try again."); }
    finally { pending.current = false; setDeleting(false); }
  }

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function loadPreview() {
    if (preview) { setReviewing(true); return; }
    if (!token || !resumeId || pending.current) return;
    pending.current = true;
    setBusy("preview");
    setError("");
    try {
      const prepared = await previewAnalysis(token, job.id, resumeId);
      setPreview({ ...prepared, skills_context: prepared.skills_context ?? "" });
      setReviewing(true);
    }
    catch (error) { setError(error instanceof Error ? error.message : "The text could not be prepared. Try again."); }
    finally { pending.current = false; setBusy(null); }
  }

  async function runAnalysis() {
    if (!token || !preview || !consent || pending.current) return;
    pending.current = true;
    setBusy("analysis");
    setError("");
    setResult(null);
    try {
      const saved = await analyzeResume(token, job.id, resumeId, preview, consent);
      setResult(saved);
      setHistory((items) => [saved, ...items]);
      await onAnalysisChange?.();
    }
    catch (error) { setError(error instanceof Error ? error.message : "The comparison did not finish. Your reviewed text is kept; try again in a minute."); }
    finally { pending.current = false; setBusy(null); setConsent(false); }
  }

  function openPrefilledApplication(selectedResumeId: string) {
    onClose();
    router.push(`/applications?job=${encodeURIComponent(job.id)}&resume=${encodeURIComponent(selectedResumeId)}`);
  }

  const problem = preview ? lengthProblem(preview) : "";
  const jobTooShort = countWords(job.description) < MIN_JOB_WORDS;
  const screen = busy === "analysis" ? "comparing" : result ? "result" : view === "history" ? "history" : reviewing && preview ? "review" : "choose";
  const screenLabel = { choose: "Choose a resume", review: "Review what will be sent", comparing: "Comparing", result: `Result: ${result?.score} out of 100`, history: "Saved comparisons" }[screen];

  // Each screen replaces the last, so move focus with it instead of leaving it on a removed button.
  const body = useRef<HTMLElement>(null);
  const shownScreen = useRef(screen);
  useEffect(() => {
    if (shownScreen.current === screen) return;
    shownScreen.current = screen;
    body.current?.focus();
  }, [screen]);

  function editPreview(changes: Partial<AnalysisPreview>) {
    if (!preview) return;
    setPreview({ ...preview, ...changes });
    setConsent(false);
  }

  function leaveResult() { setResult(null); setConsent(false); setError(""); }

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => { event.preventDefault(); if (!busy && !deleting) { if (deleteTarget) setDeleteTarget(null); else onClose(); } }}
      aria-labelledby="analysis-title"
      className="app-native-dialog m-auto max-h-[min(38.75rem,calc(100dvh_-_2rem))] w-[calc(100%_-_2rem)] max-w-[40rem] flex-col overflow-hidden rounded-[var(--radius-bento)] border border-[var(--rule)] bg-white p-0 text-[var(--ink)] shadow-[var(--shadow-raised)] open:flex"
    >
      <div className="flex shrink-0 items-center gap-2 px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
        <div className="min-w-0 flex-1">
          <h2 id="analysis-title" className="font-serif text-xl font-semibold tracking-tight">Resume match</h2>
          <p className="truncate text-[0.8125rem] text-[var(--text-muted)]">{job.position} at {job.company}</p>
        </div>
        {screen !== "history" && screen !== "comparing" && (
          <button type="button" disabled={!!busy} onClick={() => { setView("history"); leaveResult(); }} className="app-button-secondary">History</button>
        )}
        <button type="button" disabled={!!busy || deleting} aria-label="Close analysis" title="Close" onClick={onClose} className="app-icon-button app-icon-button-ghost">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <section key={screen} ref={body} tabIndex={-1} aria-label={screenLabel} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5 pt-1 outline-none sm:px-6">
        {screen === "choose" && (
          <>
            {jobTooShort && (
              <p className="app-notice-warning mb-4">This job’s description has fewer than {MIN_JOB_WORDS} words. Edit the job and paste the full posting before comparing.</p>
            )}
            <label className="app-field-label" htmlFor="analysis-resume">Choose a resume</label>
            <select
              id="analysis-resume"
              className="form-input"
              disabled={!!busy}
              value={resumeId}
              onChange={(event) => { setResumeId(event.target.value); setPreview(null); setConsent(false); setError(""); }}
            >
              <option value="">Choose a resume</option>
              {ready.map((resume) => <option key={resume.id} value={resume.id}>{resume.name}</option>)}
            </select>
            {!ready.length && (
              <p className="app-field-hint">
                No resume is ready yet. <Link href="/resumes" className="app-button-text !inline">Upload or extract one on Resumes</Link>.
              </p>
            )}
          </>
        )}

        {screen === "review" && preview && (
          <>
            <div className="divide-y divide-[var(--rule)] overflow-hidden rounded-2xl border border-[var(--rule)]">
              <ReviewText title="Resume" label="Resume text" value={preview.resume_text} onChange={(value) => editPreview({ resume_text: value })} />
              <ReviewText title="Skills" label="Selected skills context" value={preview.skills_context} placeholder="No skills are selected on this resume." onChange={(value) => editPreview({ skills_context: value })} />
              <ReviewText title="Job requirements" label="Job requirements" value={preview.job_description} onChange={(value) => editPreview({ job_description: value })} />
            </div>
            {problem && <p role="alert" className="app-field-error">{problem}</p>}
            <p className="mt-3.5 rounded-xl bg-[var(--caution-soft)] px-4 py-3 text-sm text-[#6b4104]">
              People may read this text, and Google may use it to improve its products. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a>
            </p>
            <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-6">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--bento-pine)]" />
              <span>I reviewed all three, removed private details, and agree to send them to Google Gemini.</span>
            </label>
          </>
        )}

        {screen === "comparing" && (
          <div className="pb-6 pt-4 text-center">
            <div className="app-match-link" aria-hidden="true"><b>Job</b><i /><b>Resume</b></div>
            <Elapsed />
            <p role="status" className="mt-2 text-sm text-[var(--text-muted)]">Comparing. This can take up to two minutes.</p>
          </div>
        )}

        {screen === "result" && result && (
          <>
            <MatchScore key={result.id} score={result.score} summary={result.summary} />
            {job.latestAnalysisIsStale && (
              <div className="mt-3"><OutdatedAnalysisWarning reasons={job.latestAnalysisStaleReasons} message="Run a new comparison before you apply for the most accurate result." /></div>
            )}
            {!result.matches.length && <p className="mt-3 text-sm text-[var(--text-muted)]">No requirement was clearly supported by the resume text.</p>}
            <ul className="app-match-list">
              {result.matches.map((match, index) => (
                <li key={`match-${index}`}>
                  <details className="group">
                    <summary>{match.requirement}<ChevronDown size={16} aria-hidden="true" className="ml-auto shrink-0 transition-transform group-open:rotate-180" /></summary>
                    <p>“{match.evidence}”</p>
                  </details>
                </li>
              ))}
              {result.gaps.map((gap, index) => (
                <li key={`gap-${index}`} data-gap><div>{gap}<span>Not shown</span></div></li>
              ))}
            </ul>
            {result.suggestions.length > 0 && (
              <details className="group mt-2 rounded-2xl bg-[var(--surface-inset)] px-4">
                <summary className="flex min-h-12 cursor-pointer list-none items-center font-semibold [&::-webkit-details-marker]:hidden">
                  {result.suggestions.length} recommended {result.suggestions.length === 1 ? "change" : "changes"}
                  <ChevronDown size={16} aria-hidden="true" className="ml-auto shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <ol className="list-decimal space-y-1.5 pb-3 pl-5 text-sm">
                  {result.suggestions.map((suggestion, index) => <li key={index}>{suggestion}</li>)}
                </ol>
                <p className="pb-4 text-sm text-[var(--text-muted)]">Only add what you can support in an interview.</p>
              </details>
            )}
          </>
        )}

        {screen === "history" && (
          <>
            {historyLoading && (
              <div role="status" aria-label="Loading saved comparisons" className="space-y-3">
                <span className="app-skeleton block h-12" aria-hidden="true" />
                <span className="app-skeleton block h-12" aria-hidden="true" />
              </div>
            )}
            {historyError && <p role="alert" className="app-notice-error">{historyError}</p>}
            {!historyLoading && !historyError && !history.length && <p className="py-6 text-center text-[var(--text-muted)]">No saved comparisons yet</p>}
            <ul className="divide-y divide-[var(--rule)]">
              {history.map((item) => (
                <li key={item.id} className="flex items-center gap-2.5 py-2.5 sm:gap-4">
                  <span className="w-10 shrink-0 font-serif-tall text-4xl leading-none tabular-nums">{item.score}<span className="sr-only"> out of 100</span></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.resume_name}</p>
                    <p className="text-[0.8125rem] text-[var(--text-muted)]">{formatDateTime(item.created_at)}</p>
                  </div>
                  <button type="button" disabled={deleting} onClick={() => { setResult(item); setDeleteTarget(null); }} aria-label={`View the comparison for ${item.resume_name} from ${formatDateTime(item.created_at)}`} className="app-button-secondary">View</button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => { setDeleteTarget(item); setError(""); }}
                    aria-label={`Delete the comparison for ${item.resume_name} from ${formatDateTime(item.created_at)}`}
                    title="Delete comparison"
                    className="app-icon-button app-icon-button-ghost hover:!text-[var(--danger)]"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {error && !deleteTarget && <p role="alert" className="app-notice-error mt-4">{error}</p>}
      </section>

      {screen !== "comparing" && (
        <div className="flex shrink-0 items-center gap-2 border-t border-[var(--rule)] px-4 py-3.5 sm:px-6">
          {screen === "choose" && (
            <button type="button" onClick={loadPreview} disabled={!resumeId || !!busy || jobTooShort} aria-busy={busy === "preview"} className="app-button-primary ml-auto">
              {busy === "preview" && <span className="app-spinner" aria-hidden="true" />}
              {busy === "preview" ? "Preparing text…" : "Review text"}
            </button>
          )}
          {screen === "review" && (
            <>
              <button type="button" onClick={() => { setReviewing(false); setConsent(false); setError(""); }} className="app-button-secondary">Back</button>
              <button type="button" disabled={!consent || !!problem} onClick={runAnalysis} className="app-button-primary ml-auto">Compare</button>
            </>
          )}
          {screen === "result" && result && (
            <>
              <button type="button" onClick={leaveResult} className="app-button-secondary">Back</button>
              {result.resume_id && <button type="button" onClick={() => openPrefilledApplication(result.resume_id!)} className="app-button-primary ml-auto">Track application</button>}
            </>
          )}
          {screen === "history" && (
            <button type="button" disabled={deleting} onClick={() => { setView("new"); setDeleteTarget(null); setError(""); }} className="app-button-primary ml-auto">New comparison</button>
          )}
        </div>
      )}

      {deleteTarget && <AnalysisDeleteModal resumeName={deleteTarget.resume_name} deleting={deleting} error={error} onCancel={() => { setDeleteTarget(null); setError(""); }} onConfirm={confirmDelete} />}
    </dialog>
  );
}

function Elapsed() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 500);
    return () => clearInterval(timer);
  }, []);
  return <p aria-hidden="true" className="font-serif-tall text-7xl leading-none tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>;
}

function MatchScore({ score, summary }: { score: number; summary: string }) {
  const [open, setOpen] = useState(false);
  const long = summary.length > 160;
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-[var(--bento-cobalt)] px-4 py-4 text-white sm:gap-5 sm:px-5">
      <p className="shrink-0 font-serif-tall text-[3.5rem] leading-[0.9] tabular-nums sm:text-[4rem]"><span>{score}</span><span className="text-[1.375rem] text-[#c3d2f7]">/100</span></p>
      <div className="min-w-0 text-sm sm:text-[0.9375rem]">
        <p className={long && !open ? "line-clamp-3" : undefined}>{summary}</p>
        {long && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 min-h-6 font-semibold underline">{open ? "Less" : "More"}</button>}
      </div>
    </div>
  );
}

function ReviewText({ title, label, value, placeholder, onChange }: { title: string; label: string; value: string; placeholder?: string; onChange: (value: string) => void }) {
  return (
    <details name="analysis-review" className="group">
      <summary className="flex min-h-[3.125rem] cursor-pointer list-none items-center px-4 font-semibold hover:bg-[var(--surface-inset)] focus-visible:outline-offset-[-2px] [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="ml-auto text-[0.8125rem] text-[var(--bento-pine)] group-open:hidden">Edit</span>
        <span aria-hidden="true" className="ml-auto hidden text-[0.8125rem] text-[var(--bento-pine)] group-open:inline">Close</span>
      </summary>
      <div className="px-3.5 pb-3.5">
        <textarea aria-label={label} rows={6} className="form-input leading-6" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      </div>
    </details>
  );
}
