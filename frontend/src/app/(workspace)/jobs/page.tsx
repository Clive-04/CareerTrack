"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, History, Plus, Trash2 } from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import Modal from "@/components/Modal";
import WorkspacePage from "@/components/WorkspacePage";
import JobDescription from "@/components/JobDescription";
import DescriptionFormattingToolbar from "@/components/DescriptionFormattingToolbar";
import { useJobs, type Job } from "@/components/JobsProvider";
import { useApplications } from "@/components/ApplicationsProvider";
import { useInterviews } from "@/components/InterviewsProvider";
import ResumeAnalysisDialog from "@/components/ResumeAnalysisDialog";
import ActionMenu from "@/components/ActionMenu";
import FilterCount from "@/components/FilterCount";
import ScoreLine from "@/components/ScoreLine";
import ScoreRing from "@/components/ScoreRing";
import SearchField, { SEARCH_ABOVE } from "@/components/SearchField";
import FormField, { fieldProps, focusFirstInvalid } from "@/components/FormField";
import { ListSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import { countWords, MIN_JOB_WORDS, MAX_JOB_CHARACTERS } from "@/lib/jobDescription";
import { focusPage } from "@/lib/focusPage";
import useLeavingItem from "@/hooks/useLeavingItem";
import useNewIds from "@/hooks/useNewIds";
import useSavedId from "@/hooks/useSavedId";

const employmentTypes = ["All types", "Full-time", "Part-time", "Contract", "Internship"];

const emptyForm = {
  company: "",
  position: "",
  location: "",
  employmentType: "Full-time",
  salary: "",
  description: "",
};

type JobForm = typeof emptyForm;
type JobErrors = Partial<Record<"company" | "position" | "description", string>>;

function validate(form: JobForm): JobErrors {
  const errors: JobErrors = {};
  if (!form.company.trim()) errors.company = "Enter the company name.";
  if (!form.position.trim()) errors.position = "Enter the position title.";
  const words = countWords(form.description);
  if (form.description.length > MAX_JOB_CHARACTERS) {
    errors.description = "Shorten the description to 20,000 characters or fewer.";
  } else if (words < MIN_JOB_WORDS) {
    errors.description = `Add at least ${MIN_JOB_WORDS - words} more words. Paste the original posting so the resume match has requirements to compare.`;
  }
  return errors;
}

function setUrl(search: string, mode: "push" | "replace" = "push") {
  const url = search ? `/jobs?${search}` : "/jobs";
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export default function JobsPage() {
  const {
    jobs,
    createJob,
    updateJob,
    deleteJob,
    refreshJobs,
    isLoading: jobsLoading,
    error: jobsError,
  } = useJobs();
  const { applications } = useApplications();
  const { interviews } = useInterviews();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [locationFilter, setLocationFilter] = useState("All locations");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [jobToDelete, setJobToDelete] = useState<Job | null>(null);
  const [analysisJob, setAnalysisJob] = useState<Job | null>(null);
  const [analysisView, setAnalysisView] = useState<"new" | "history">("new");
  const urlHandled = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [savedId, setSavedId] = useSavedId();
  const { rows, leavingId, setLeaving } = useLeavingItem(jobs);
  const newIds = useNewIds(jobs.map((job) => job.id), jobsLoading);

  const closeForm = useCallback(() => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setAttempted(false);
    setRequestError("");
  }, []);


  function openAddJob() {
    setEditingId(null);
    setForm(emptyForm);
    setAttempted(false);
    setRequestError("");
    setShowForm(true);
  }

  /*
   * URL state: ?id=<job> opens a job, ?new=1 opens the add form,
   * ?analysis=<job>[&view=history] opens the resume analysis.
   */
  useEffect(() => {
    if (urlHandled.current || jobsLoading) return;
    urlHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const id = params.get("id") ?? params.get("analysis");
      if (id && jobs.some((job) => job.id === id)) setSelectedId(id);
      if (params.get("new") === "1") {
        openAddJob();
        setUrl("", "replace");
      }
      const analysisTarget = jobs.find((item) => item.id === params.get("analysis"));
      if (analysisTarget) {
        setAnalysisView(params.get("view") === "history" ? "history" : "new");
        setAnalysisJob(analysisTarget);
        setUrl(`id=${analysisTarget.id}`, "replace");
      }
    });
    return () => { active = false; };
  }, [jobs, jobsLoading]);

  useEffect(() => {
    const syncFromUrl = () => setSelectedId(new URLSearchParams(window.location.search).get("id"));
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const locations = useMemo(() => ["All locations", ...new Set(jobs.map((job) => job.location))], [jobs]);
  const applicationByJob = useMemo(
    () => new Map(applications.map((application) => [application.jobId, application])),
    [applications],
  );

  const filteredJobs = rows.filter((job) => {
    const matchesSearch = `${job.company} ${job.position} ${job.location}`.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "All types" || job.employmentType === typeFilter;
    const matchesLocation = locationFilter === "All locations" || job.location === locationFilter;
    return matchesSearch && matchesType && matchesLocation;
  });
  const shownCount = filteredJobs.filter((job) => job.id !== leavingId).length;
  const filtersActive = jobs.length > 0 && (search !== "" || typeFilter !== "All types" || locationFilter !== "All locations");

  // Wide screens always show a record; phones show the list until one is chosen.
  const selectedJob = jobs.find((job) => job.id === selectedId) ?? null;
  const shownJob = selectedJob ?? filteredJobs.find((job) => job.id !== leavingId) ?? null;

  function selectJob(id: string | null) {
    setSelectedId(id);
    setUrl(id ? `id=${id}` : "");
    if (id) window.requestAnimationFrame(() => document.getElementById("job-detail-title")?.focus({ preventScroll: window.innerWidth >= 1024 }));
  }

  function closeJob() {
    const rowId = `job-row-${selectedId}`;
    selectJob(null);
    window.requestAnimationFrame(() => {
      const row = document.getElementById(rowId);
      if (row) row.focus();
      else focusPage();
    });
  }

  function clearFilters() {
    setSearch("");
    setTypeFilter("All types");
    setLocationFilter("All locations");
  }

  function openEditJob(job: Job) {
    setEditingId(job.id);
    setForm({
      company: job.company,
      position: job.position,
      location: job.location,
      employmentType: job.employmentType,
      salary: job.salary === "Not specified" ? "" : job.salary,
      description: job.description,
    });
    setAttempted(false);
    setRequestError("");
    setShowForm(true);
  }

  const errors = attempted ? validate(form) : {};

  async function handleSaveJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (Object.keys(validate(form)).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    const jobData = {
      company: form.company.trim(),
      position: form.position.trim(),
      location: form.location.trim() || "Not specified",
      employmentType: form.employmentType,
      salary: form.salary.trim() || "Not specified",
      description: form.description.trim(),
    };

    setSaving(true);
    setRequestError("");
    try {
      if (editingId !== null) {
        await updateJob(editingId, jobData);
        setSavedId(editingId);
        toast("Job updated.");
      } else {
        await createJob(jobData);
        toast(`${jobData.position} added.`);
        clearFilters();
      }
      closeForm();
    } catch (error) {
      // Entered values stay in the form so nothing has to be retyped.
      setRequestError(error instanceof Error ? error.message : "The job could not be saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteJob() {
    if (!jobToDelete) return;
    setDeleteError("");
    setLeaving(jobToDelete);
    try {
      await deleteJob(jobToDelete.id);
      toast(`${jobToDelete.position} deleted.`);
      if (selectedId === jobToDelete.id) selectJob(null);
      setLocationFilter("All locations");
      setJobToDelete(null);
    } catch (error) {
      setLeaving(null);
      setDeleteError(error instanceof Error ? error.message : "The job could not be deleted. Try again.");
    }
  }

  const deleteApplication = jobToDelete ? applicationByJob.get(jobToDelete.id) : undefined;
  const deleteInterviewCount = deleteApplication
    ? interviews.filter((interview) => interview.applicationId === deleteApplication.id).length
    : 0;
  const wordCount = countWords(form.description);

  return (
    <>
      <WorkspacePage
        title="Jobs"
        description={jobsLoading && jobs.length === 0 ? "Loading…" : jobsError && jobs.length === 0 ? undefined : <FilterCount summary={`${jobs.length} saved`} shown={shownCount} total={jobs.length} active={filtersActive} onClear={clearFilters} />}
        overlap
        recordOpen={selectedJob !== null}
        action={
          <button type="button" onClick={openAddJob} className="app-band-action">
            <Plus size={18} aria-hidden="true" />
            <span>Add job</span>
          </button>
        }
        line={jobs.length > 0 && <ScoreLine jobs={jobs} selectedId={selectedJob?.id} shownId={shownJob?.id} onSelect={selectJob} />}
      >
        {selectedJob && (
          <button type="button" onClick={closeJob} className="app-button-secondary max-md:min-h-11 lg:hidden">
            <ArrowLeft size={15} aria-hidden="true" />
            All jobs
          </button>
        )}

        {jobsError && <p role="alert" className="app-notice-error">{jobsError}</p>}

        {jobsLoading && jobs.length === 0 && <ListSkeleton rows={5} label="Loading your jobs" />}

        {!jobsLoading && rows.length === 0 && !jobsError && (
          <div className="app-empty-state">
            <h2 className="app-section-title">No jobs yet</h2>
            <p className="mx-auto mt-2 max-w-md text-[0.9375rem] text-slate-600">
              Add a role you’re interested in. Include the full description so your resume has something to be compared against.
            </p>
            <button type="button" onClick={openAddJob} className="app-button-secondary mt-5">
              <Plus size={17} aria-hidden="true" />Add your first job
            </button>
          </div>
        )}

        {rows.length > 0 && (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)]">
            <section aria-label="Job list" className={selectedJob ? "hidden lg:block" : ""}>
              {jobs.length > SEARCH_ABOVE && (
                <div className="mb-4 space-y-2">
                  <SearchField label="Search jobs" placeholder="Search company, role, or location" value={search} onChange={setSearch} />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Employment type" className="form-input">
                      {employmentTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                    <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)} aria-label="Location" className="form-input">
                      {locations.map((location) => <option key={location} value={location}>{location}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {filteredJobs.length === 0 ? (
                <div className="app-empty-state !py-8">
                  <p className="font-medium">No jobs match</p>
                </div>
              ) : (
                <ul className="app-surface divide-y divide-[var(--rule)] overflow-hidden">
                  {filteredJobs.map((job) => {
                    const isLeaving = job.id === leavingId;
                    const motion = isLeaving ? "app-item-leaving" : job.id === savedId ? "app-item-saved" : newIds.has(job.id) ? "app-item-new" : undefined;
                    return (
                      <li key={job.id} inert={isLeaving} className={motion}>
                        <button
                          id={`job-row-${job.id}`}
                          type="button"
                          onClick={() => selectJob(job.id)}
                          aria-current={selectedJob?.id === job.id ? "true" : undefined}
                          data-default={!selectedJob && shownJob?.id === job.id ? "true" : undefined}
                          className="app-record-row"
                        >
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 font-semibold leading-snug [overflow-wrap:anywhere]">{job.position}</span>
                            {job.latestAnalysisScore !== null && (
                              <span className="font-serif-tall text-[1.625rem] leading-none">
                                <span className="sr-only">Resume match </span>{job.latestAnalysisScore}
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 flex items-baseline justify-between gap-3 text-sm text-[#5e5a52]">
                            <span className="min-w-0 [overflow-wrap:anywhere]">{job.company}, {job.location}</span>
                            <span className="shrink-0">{applicationByJob.get(job.id)?.status ?? "Not tracked"}</span>
                          </span>
                          {job.latestAnalysisIsStale && <span className="mt-0.5 block text-right text-sm font-semibold text-[#8a5308]">Match out of date</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {shownJob && (
              <section
                aria-labelledby="job-detail-title"
                className={`app-surface lg:sticky lg:top-[5.5rem] lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto ${selectedJob ? "" : "hidden lg:block"}`}
              >
                <JobDetail
                  job={shownJob}
                  application={applicationByJob.get(shownJob.id)}
                  onAnalyze={(view) => { setAnalysisView(view); setAnalysisJob(shownJob); }}
                  onEdit={() => openEditJob(shownJob)}
                  onDelete={() => { setDeleteError(""); setJobToDelete(shownJob); }}
                />
              </section>
            )}
          </div>
        )}
      </WorkspacePage>

      <Modal
        open={showForm}
        onClose={closeForm}
        busy={saving}
        title={editingId !== null ? "Edit job" : "Add job"}
        description={editingId !== null ? "Update the details of this role." : "Record a role you want to pursue."}
      >
        <form ref={formRef} noValidate onSubmit={handleSaveJob} className="app-modal-form">
          <div className="app-modal-body space-y-6">
            <fieldset className="space-y-4">
              <legend className="mb-3 text-sm font-semibold text-slate-900">The role</legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField id="job-company" label="Company" required error={errors.company}>
                  <input
                    {...fieldProps("job-company", errors.company)}
                    data-autofocus
                    value={form.company}
                    onChange={(event) => setForm({ ...form, company: event.target.value })}
                    autoComplete="organization"
                    className="form-input"
                  />
                </FormField>
                <FormField id="job-position" label="Position" required error={errors.position}>
                  <input
                    {...fieldProps("job-position", errors.position)}
                    value={form.position}
                    onChange={(event) => setForm({ ...form, position: event.target.value })}
                    autoComplete="organization-title"
                    className="form-input"
                  />
                </FormField>
                <FormField id="job-location" label="Location">
                  <input
                    id="job-location"
                    value={form.location}
                    onChange={(event) => setForm({ ...form, location: event.target.value })}
                    placeholder="City, or Remote"
                    className="form-input"
                  />
                </FormField>
                <FormField id="job-type" label="Employment type">
                  <select id="job-type" value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value })} className="form-input">
                    {employmentTypes.slice(1).map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </FormField>
              </div>
              <FormField id="job-salary" label="Salary">
                <input
                  id="job-salary"
                  value={form.salary}
                  onChange={(event) => setForm({ ...form, salary: event.target.value })}
                  placeholder="₱30,000–₱40,000 / month"
                  className="form-input"
                />
              </FormField>
            </fieldset>
            <fieldset>
              <legend className="mb-3 text-sm font-semibold text-slate-900">The posting</legend>
              <FormField
                id="job-description"
                label="Job description"
                required
                error={errors.description}
                hint={<><span className="tabular-nums">{wordCount}</span> of {MIN_JOB_WORDS} words minimum. Paste the original posting where possible.</>}
              >
                <DescriptionFormattingToolbar
                  textareaRef={descriptionRef}
                  value={form.description}
                  maxLength={MAX_JOB_CHARACTERS}
                  onChange={(description) => setForm({ ...form, description })}
                />
                <textarea
                  {...fieldProps("job-description", errors.description, true)}
                  ref={descriptionRef}
                  rows={10}
                  maxLength={MAX_JOB_CHARACTERS}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Responsibilities, required skills, experience, and qualifications"
                  className="form-input resize-y !rounded-t-none"
                />
              </FormField>
            </fieldset>
          </div>
          {requestError && <p role="alert" className="app-notice-error">{requestError}</p>}
          <div className="app-modal-footer">
            <button type="button" onClick={closeForm} disabled={saving} className="app-button-secondary">Cancel</button>
            <button type="submit" disabled={saving} aria-busy={saving} className="app-button-primary">
              {saving && <span className="app-spinner !border-white/30 !border-t-white" aria-hidden="true" />}
              {editingId !== null ? "Save changes" : "Add job"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={jobToDelete !== null}
        title="Delete this job?"
        description={jobToDelete && (
          <>
            <p>“{jobToDelete.position}” at {jobToDelete.company} will be permanently deleted, along with its resume analysis history.</p>
            {deleteApplication && (
              <p className="font-medium text-red-700">
                Its tracked application{deleteInterviewCount > 0 ? ` and ${deleteInterviewCount} interview${deleteInterviewCount === 1 ? "" : "s"}` : ""} will also be deleted.
              </p>
            )}
            <p>This can’t be undone.</p>
          </>
        )}
        error={deleteError}
        confirmLabel="Delete job"
        onCancel={() => setJobToDelete(null)}
        onConfirm={confirmDeleteJob}
      />

      {analysisJob && (
        <ResumeAnalysisDialog
          key={analysisJob.id}
          job={jobs.find((job) => job.id === analysisJob.id) ?? analysisJob}
          initialView={analysisView}
          onAnalysisChange={refreshJobs}
          onClose={() => setAnalysisJob(null)}
        />
      )}
    </>
  );
}

function JobDetail({
  job,
  application,
  onAnalyze,
  onEdit,
  onDelete,
}: {
  job: Job;
  application: ReturnType<typeof useApplications>["applications"][number] | undefined;
  onAnalyze: (view: "new" | "history") => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const compareLabel = job.latestAnalysisIsStale
    ? "Re-run resume match"
    : job.latestAnalysisScore !== null
      ? "Compare again"
      : "Compare my resume";

  const applicationHref = application ? `/applications?q=${encodeURIComponent(job.position)}` : `/applications?job=${job.id}`;
  const menu = (
    <ActionMenu
      label={`More actions for ${job.position} at ${job.company}`}
      buttonClassName="app-icon-button max-lg:!h-11 max-lg:!w-11"
      items={[
        { label: "Past comparisons", icon: History, onSelect: () => onAnalyze("history") },
        { label: "Delete job", icon: Trash2, tone: "danger", onSelect: onDelete },
      ]}
    />
  );

  return (
    <article className="pb-16 lg:pb-0">
      <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
        <div className="min-w-0">
          <h2 id="job-detail-title" tabIndex={-1} className="font-display text-[1.75rem] leading-tight outline-none [overflow-wrap:anywhere]">{job.position}</h2>
          <p className="mt-1 text-[0.9375rem] text-[#5e5a52]">{job.company}{application && `, ${application.status.toLowerCase()}`}</p>
        </div>
        <div className="lg:hidden">{menu}</div>
      </div>

      {/* Stays in view while a long description scrolls. Phones have the bar at the bottom. */}
      <div className="sticky top-0 z-10 hidden flex-wrap items-center gap-2 bg-white px-7 py-4 lg:flex">
        <button type="button" onClick={() => onAnalyze("new")} className="app-button-primary">{compareLabel}</button>
        <Link href={applicationHref} className="app-button-secondary">{application ? "View application" : "Track application"}</Link>
        <button type="button" onClick={onEdit} className="app-button-secondary">Edit</button>
        {menu}
      </div>

      <dl className="mx-5 mt-4 grid grid-cols-2 gap-x-8 gap-y-3 border-y border-[var(--rule)] py-4 text-sm sm:mx-7 sm:flex sm:flex-wrap lg:mt-0">
        <Detail term="Location" value={job.location} />
        <Detail term="Type" value={job.employmentType} />
        <Detail term="Salary" value={job.salary} />
        <Detail term="Added" value={job.dateAdded} />
      </dl>

      {job.latestAnalysisScore !== null && (
        <div className="mx-5 flex flex-wrap items-center gap-4 border-b border-[var(--rule)] py-5 text-[#1e3369] sm:mx-7">
          <ScoreRing score={job.latestAnalysisScore} isStale={job.latestAnalysisIsStale} />
          {job.latestAnalysisIsStale ? (
            <div role="status" className="min-w-0 flex-1 basis-36 text-sm text-[#8a5308]">
              <p className="font-semibold">Resume match is out of date</p>
              <ul>{job.latestAnalysisStaleReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
            </div>
          ) : (
            <p className="min-w-0 flex-1 basis-24 text-sm text-[#5e5a52]">Resume match out of 100</p>
          )}
          <button type="button" onClick={() => onAnalyze("history")} className="app-button-secondary max-md:min-h-11">See why</button>
        </div>
      )}

      <div className="px-5 py-5 sm:px-7">
        <h3 className="app-section-title mb-3">Job description</h3>
        <JobDescription description={job.description} collapsible={false} headingLevel={4} />
      </div>

      {/* Sticky Bottom Action Dock on Mobile/Tablet (<lg) with safe-area offset */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 border-t border-[#dfd9ca] bg-white/95 px-3 py-2.5 backdrop-blur-md md:bottom-0 lg:hidden">
        <button type="button" onClick={() => onAnalyze("new")} className="app-button-primary min-h-11 min-w-0 flex-1 truncate">
          {job.latestAnalysisIsStale ? "Re-run" : "Compare"}
        </button>
        <Link href={applicationHref} className="app-button-secondary min-h-11 min-w-0 flex-1 truncate">{application ? "View app" : "Track app"}</Link>
        <button type="button" onClick={onEdit} className="app-button-secondary min-h-11 shrink-0">Edit</button>
      </div>
    </article>
  );
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[#5e5a52]">{term}</dt>
      <dd className="mt-0.5 font-semibold [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}
