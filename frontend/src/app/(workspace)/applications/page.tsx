"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Clock, Plus, Trash2 } from "lucide-react";
import ActionMenu from "@/components/ActionMenu";
import ConfirmModal from "@/components/ConfirmModal";
import Modal from "@/components/Modal";
import WorkspacePage from "@/components/WorkspacePage";
import {
  useApplications,
  type Application,
  type ApplicationStatus,
} from "@/components/ApplicationsProvider";
import { useJobs } from "@/components/JobsProvider";
import { useResumes } from "@/components/ResumesProvider";
import { useInterviews } from "@/components/InterviewsProvider";
import OutdatedAnalysisWarning from "@/components/OutdatedAnalysisWarning";
import ExpandableText from "@/components/ExpandableText";
import CollapsibleTray from "@/components/CollapsibleTray";
import DisabledActionHint from "@/components/DisabledActionHint";
import StageLine from "@/components/StageLine";
import { CareerTrack } from "@/components/CareerTrack";
import FormField, { fieldProps, focusFirstInvalid } from "@/components/FormField";
import FilterCount from "@/components/FilterCount";
import SearchField, { SEARCH_ABOVE } from "@/components/SearchField";
import { ListSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import useLeavingItem from "@/hooks/useLeavingItem";
import useNewIds from "@/hooks/useNewIds";
import useSavedId from "@/hooks/useSavedId";
import useStatusSave from "@/hooks/useStatusSave";
import { focusPage } from "@/lib/focusPage";
import { APPLICATION_STATUSES, isClosedStatus, TRACK_STAGES } from "@/lib/applicationStatus";
import { daysBetween, FOLLOW_UP_AFTER_DAYS } from "@/lib/nextSteps";

type ApplicationForm = {
  jobId: string;
  dateApplied: string;
  status: ApplicationStatus;
  notes: string;
  resumeId: string;
};
type FormErrors = Partial<Record<"jobId" | "dateApplied", string>>;

const emptyForm: ApplicationForm = { jobId: "", dateApplied: "", status: "Applied", notes: "", resumeId: "" };

function getLocalDate() {
  return new Date().toLocaleDateString("en-CA");
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function validate(form: ApplicationForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.jobId) errors.jobId = "Choose the job you applied for.";
  if (!form.dateApplied && form.status !== "Saved") errors.dateApplied = "Enter the date you applied, or set the status to Saved.";
  return errors;
}

export default function ApplicationsPage() {
  const {
    applications,
    createApplication,
    updateApplication,
    deleteApplication,
    isLoading: applicationsLoading,
    error: applicationsError,
  } = useApplications();
  const { jobs, isLoading: jobsLoading } = useJobs();
  const { resumes, isLoading: resumesLoading } = useResumes();
  const { interviews } = useInterviews();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState<ApplicationStatus | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ApplicationForm>(emptyForm);
  const [applicationToDelete, setApplicationToDelete] = useState<Application | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [closedOpen, setClosedOpen] = useState(false);
  const [savedId, setSavedId] = useSavedId();
  const { rows, leavingId, setLeaving } = useLeavingItem(applications);
  const urlHandled = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { savingIds, saveStatus } = useStatusSave();
  const newIds = useNewIds(applications.map((application) => application.id), applicationsLoading);
  const today = getLocalDate();

  /*
   * Deep links, applied before paint:
   *   ?job=<id>[&resume=<id>]  opens a new application for that job
   *   ?status=<Status>         filters to that stage, or opens the closed list
   *   ?q=<text>                pre-fills the search
   */
  /* eslint-disable react-hooks/set-state-in-effect */
  useLayoutEffect(() => {
    if (urlHandled.current || jobsLoading || resumesLoading) return;
    urlHandled.current = true;

    const params = new URLSearchParams(window.location.search);
    const status = params.get("status");
    const linkedStage = TRACK_STAGES.find((item) => item === status);
    if (linkedStage) setStage(linkedStage);
    else if (status === "Rejected" || status === "Withdrawn") setClosedOpen(true);
    const query = params.get("q");
    if (query) setSearch(query.slice(0, 200));

    const jobId = params.get("job") ?? "";
    const resumeId = params.get("resume") ?? "";
    if (jobs.some((job) => job.id === jobId)) {
      setEditingId(null);
      setForm({
        ...emptyForm,
        jobId,
        resumeId: resumes.some((resume) => resume.id === resumeId)
          ? resumeId
          : resumes.find((resume) => resume.isDefault)?.id ?? "",
        dateApplied: getLocalDate(),
      });
      setAttempted(false);
      setRequestError("");
      setShowForm(true);
    }
    if (params.size > 0) window.history.replaceState(null, "", "/applications");
  }, [jobs, jobsLoading, resumes, resumesLoading]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const withInterviews = new Set(interviews.map((interview) => interview.applicationId));
  const filteredApplications = rows
    .filter((application) => {
      const matchesSearch = `${application.company} ${application.position} ${application.location}`
        .toLowerCase()
        .includes(search.toLowerCase());
      return matchesSearch && (stage === null || application.status === stage);
    })
    .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied) || b.id.localeCompare(a.id));

  const openRows = filteredApplications.filter((application) => !isClosedStatus(application.status));
  const closedRows = filteredApplications.filter((application) => isClosedStatus(application.status));
  const shownCount = filteredApplications.filter((application) => application.id !== leavingId).length;
  const filtersActive = applications.length > 0 && (search !== "" || stage !== null);
  const openCount = applications.filter((application) => !isClosedStatus(application.status)).length;
  const stageCounts = new Map<ApplicationStatus, number>();
  applications.forEach(({ status }) => stageCounts.set(status, (stageCounts.get(status) ?? 0) + 1));

  function clearFilters() {
    setSearch("");
    setStage(null);
  }

  function showAll() {
    clearFilters();
    focusPage();
  }

  function openAddApplication() {
    const trackedJobs = new Set(applications.map((application) => application.jobId));
    setEditingId(null);
    setForm({
      ...emptyForm,
      jobId: jobs.find((job) => !trackedJobs.has(job.id))?.id ?? "",
      dateApplied: getLocalDate(),
      resumeId: resumes.find((resume) => resume.isDefault)?.id ?? "",
    });
    setAttempted(false);
    setRequestError("");
    setShowForm(true);
  }

  function openEditApplication(application: Application) {
    setEditingId(application.id);
    setForm({
      jobId: application.jobId,
      dateApplied: application.dateApplied,
      status: application.status,
      notes: application.notes,
      resumeId: application.resumeId,
    });
    setAttempted(false);
    setRequestError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setAttempted(false);
    setRequestError("");
  }

  const errors = attempted ? validate(form) : {};

  async function handleSaveApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (Object.keys(validate(form)).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    setSaving(true);
    setRequestError("");
    try {
      if (editingId !== null) {
        await updateApplication(editingId, { ...form, notes: form.notes.trim() });
        setSavedId(editingId);
        toast("Application updated.");
      } else {
        await createApplication({ ...form, notes: form.notes.trim() });
        toast("Application tracked.");
        clearFilters();
      }
      closeForm();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "The application could not be saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(application: Application, status: ApplicationStatus) {
    try {
      await updateApplication(application.id, {
        jobId: application.jobId,
        dateApplied: application.dateApplied || (status === "Saved" ? "" : getLocalDate()),
        status,
        notes: application.notes,
        resumeId: application.resumeId,
      });
      toast(`${application.position} moved to ${status}.`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "The status could not be changed. Try again.", "error");
    }
  }

  async function confirmDeleteApplication() {
    if (!applicationToDelete) return;
    setDeleteError("");
    setLeaving(applicationToDelete);
    try {
      await deleteApplication(applicationToDelete.id);
      toast(`Application for ${applicationToDelete.position} deleted.`);
      setApplicationToDelete(null);
    } catch (error) {
      setLeaving(null);
      setDeleteError(error instanceof Error ? error.message : "The application could not be deleted. Try again.");
    }
  }

  const selectedJob = jobs.find((job) => job.id === form.jobId);
  const deleteInterviewCount = applicationToDelete
    ? interviews.filter((interview) => interview.applicationId === applicationToDelete.id).length
    : 0;

  function renderRow(application: Application) {
    const daysSince = application.dateApplied ? daysBetween(application.dateApplied, today) : null;
    const needsFollowUp = (application.status === "Applied" || application.status === "Assessment")
      && daysSince !== null && daysSince >= FOLLOW_UP_AFTER_DAYS && !withInterviews.has(application.id);

    const isLeaving = application.id === leavingId;
    const motion = isLeaving ? "app-item-leaving" : application.id === savedId ? "app-item-saved" : "";
    const name = `${application.position} at ${application.company}`;

    return (
      <li
        key={application.id}
        inert={isLeaving}
        className={newIds.has(application.id) ? "app-item-new" : undefined}
      >
        <article aria-labelledby={`application-${application.id}-title`} className={`app-application-row ${motion}`}>
          <div className="min-w-0">
            <h3 id={`application-${application.id}-title`} className="font-semibold [overflow-wrap:anywhere]">{application.position}</h3>
            <p className="text-sm text-[#5e5a52] [overflow-wrap:anywhere]">
              {application.company},{" "}
              {application.dateApplied ? (
                <>applied <time dateTime={application.dateApplied}>{formatDate(application.dateApplied)}</time></>
              ) : "not applied yet"}
              {application.resumeId && <span className="block">{application.resumeName}</span>}
            </p>
            {needsFollowUp && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a5308]">
                <Clock size={14} aria-hidden="true" />No reply recorded in {daysSince} days
              </p>
            )}
            {application.notes && (
              <div className="mt-1.5 max-w-[60ch] text-sm"><ExpandableText text={application.notes} /></div>
            )}
          </div>

          {isClosedStatus(application.status) ? <span className="max-lg:hidden" /> : <CareerTrack status={application.status} />}

          <select
            aria-label={`Status for ${name}`}
            value={application.status}
            disabled={savingIds.includes(application.id)}
            aria-busy={savingIds.includes(application.id)}
            onChange={(event) => {
              const status = event.target.value as ApplicationStatus;
              void saveStatus(application.id, event.target, () => changeStatus(application, status));
            }}
            className="form-input min-h-11 text-sm"
          >
            {APPLICATION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <button type="button" aria-label={`Edit application for ${name}`} onClick={() => openEditApplication(application)} className="app-button-secondary max-lg:min-h-11">
            Edit
          </button>
          <ActionMenu
            label={`More actions for ${name}`}
            buttonClassName="app-icon-button max-lg:!h-11 max-lg:!w-11"
            items={[{
              label: "Delete application",
              icon: Trash2,
              tone: "danger",
              onSelect: () => { setDeleteError(""); setApplicationToDelete(application); },
            }]}
          />
        </article>
      </li>
    );
  }

  return (
    <>
      <WorkspacePage
        title="Applications"
        description={applicationsLoading && applications.length === 0 ? "Loading…" : applicationsError && applications.length === 0 ? undefined : <FilterCount summary={`${openCount} open`} shown={shownCount} total={applications.length} active={filtersActive} onClear={clearFilters} />}
        overlap
        action={
          <button
            type="button"
            onClick={openAddApplication}
            disabled={jobs.length === 0}
            aria-describedby={jobs.length === 0 ? "applications-add-hint" : undefined}
            className="app-band-action"
          >
            <Plus size={18} aria-hidden="true" />
            <span>Track application</span>
          </button>
        }
        hint={
          jobs.length === 0 ? (
            <DisabledActionHint
              id="applications-add-hint"
              message="Requires a saved job first."
              actionLabel="Add a job"
              href="/jobs?new=1"
            />
          ) : undefined
        }
        line={
          applications.length > 0 ? (
            <StageLine
              counts={stageCounts}
              selected={stage}
              onSelect={setStage}
            />
          ) : undefined
        }
      >
        {applicationsError && <p role="alert" className="app-notice-error">{applicationsError}</p>}
        {applicationsLoading && applications.length === 0 && <ListSkeleton rows={5} label="Loading your applications" />}

        {!applicationsLoading && rows.length === 0 && !applicationsError && (
          <div className="app-empty-state">
            <h2 className="app-section-title">No applications yet</h2>
            <p className="mx-auto mt-2 max-w-md text-[0.9375rem] text-slate-600">
              {jobs.length === 0
                ? "Applications are tracked against a saved job. Add the job first."
                : "When you apply for one of your saved jobs, track it here to follow each stage."}
            </p>
            {jobs.length === 0 ? (
              <Link href="/jobs?new=1" className="app-button-secondary mt-5">Add a job</Link>
            ) : (
              <button type="button" onClick={openAddApplication} className="app-button-secondary mt-5">
                <Plus size={17} aria-hidden="true" />Track your first application
              </button>
            )}
          </div>
        )}

        {rows.length > 0 && (
          <div className="space-y-4">
            {applications.length > SEARCH_ABOVE && (
              <SearchField label="Search applications" placeholder="Search company, role, or location" value={search} onChange={setSearch} />
            )}

            {filteredApplications.length === 0 && (
              <div className="app-empty-state">
                <p className="font-medium">No applications match</p>
                <button type="button" onClick={showAll} className="app-button-secondary mt-4">Show all</button>
              </div>
            )}

            {openRows.length > 0 && (
              <section aria-labelledby="open-title">
                <h2 id="open-title" className="sr-only">Open applications</h2>
                <ul className="app-surface divide-y divide-[var(--rule)]">{openRows.map(renderRow)}</ul>
              </section>
            )}

            {closedRows.length > 0 && (
              <CollapsibleTray
                title="Closed"
                count={closedRows.length}
                defaultOpen={closedOpen || search !== ""}
                onToggle={(open) => { if (search === "") setClosedOpen(open); }}
              >
                <ul className="app-surface divide-y divide-[var(--rule)]">{closedRows.map(renderRow)}</ul>
              </CollapsibleTray>
            )}
          </div>
        )}
      </WorkspacePage>

      <Modal
        open={showForm}
        onClose={closeForm}
        busy={saving}
        title={editingId !== null ? "Edit application" : "Track application"}
        description={editingId !== null ? "Update this application’s details." : "Record an application for one of your saved jobs."}
      >
        <form ref={formRef} noValidate onSubmit={handleSaveApplication} className="app-modal-form">
          <div className="app-modal-body space-y-5">
            <FormField id="application-job" label="Job" required error={errors.jobId}>
              <select
                {...fieldProps("application-job", errors.jobId)}
                data-autofocus
                disabled={editingId !== null}
                value={form.jobId}
                onChange={(event) => setForm({ ...form, jobId: event.target.value })}
                className="form-input"
              >
                <option value="">{jobs.length === 0 ? "No saved jobs yet" : "Choose a saved job"}</option>
                {jobs.map((job) => <option key={job.id} value={job.id}>{job.position} at {job.company}</option>)}
              </select>
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id="application-status" label="Status">
                <select
                  id="application-status"
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value as ApplicationStatus })}
                  className="form-input"
                >
                  {APPLICATION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </FormField>
              <FormField id="application-date" label="Date applied" required={form.status !== "Saved"} error={errors.dateApplied}>
                <input
                  {...fieldProps("application-date", errors.dateApplied)}
                  type="date"
                  value={form.dateApplied}
                  onChange={(event) => setForm({ ...form, dateApplied: event.target.value })}
                  className="form-input"
                />
              </FormField>
            </div>
            <FormField id="application-resume" label="Resume used">
              <select id="application-resume" value={form.resumeId} onChange={(event) => setForm({ ...form, resumeId: event.target.value })} className="form-input">
                <option value="">None</option>
                {resumes.map((resume) => (
                  <option key={resume.id} value={resume.id}>{resume.name}{resume.isDefault ? " (default)" : ""}</option>
                ))}
              </select>
            </FormField>
            {selectedJob?.latestAnalysisIsStale && (
              <OutdatedAnalysisWarning
                reasons={selectedJob.latestAnalysisStaleReasons}
                message="The resume match for this job is out of date. You can still save the application."
              />
            )}
            <FormField id="application-notes" label="Notes">
              <textarea
                id="application-notes"
                rows={4}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Recruiter contact, follow-up dates, anything worth remembering"
                className="form-input resize-y"
              />
            </FormField>
          </div>
          {requestError && <p role="alert" className="app-notice-error">{requestError}</p>}
          <div className="app-modal-footer">
            <button type="button" onClick={closeForm} disabled={saving} className="app-button-secondary">Cancel</button>
            <button type="submit" disabled={saving} aria-busy={saving} className="app-button-primary">
              {saving && <span className="app-spinner !border-white/30 !border-t-white" aria-hidden="true" />}
              {editingId !== null ? "Save changes" : "Track application"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={applicationToDelete !== null}
        title="Delete this application?"
        description={applicationToDelete && (
          <>
            <p>Your application for {applicationToDelete.position} at {applicationToDelete.company} will be permanently deleted. The saved job stays.</p>
            {deleteInterviewCount > 0 && (
              <p className="font-medium text-red-700">
                {deleteInterviewCount} interview{deleteInterviewCount === 1 ? "" : "s"} for this application will also be deleted.
              </p>
            )}
            <p>This can’t be undone.</p>
          </>
        )}
        error={deleteError}
        confirmLabel="Delete application"
        onCancel={() => setApplicationToDelete(null)}
        onConfirm={confirmDeleteApplication}
      />
    </>
  );
}
