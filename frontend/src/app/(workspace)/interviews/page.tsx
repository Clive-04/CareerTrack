"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import ActionMenu from "@/components/ActionMenu";
import ConfirmModal from "@/components/ConfirmModal";
import Modal from "@/components/Modal";
import WorkspacePage from "@/components/WorkspacePage";
import CollapsibleTray from "@/components/CollapsibleTray";
import DisabledActionHint from "@/components/DisabledActionHint";
import FormField, { fieldProps, focusFirstInvalid } from "@/components/FormField";
import FilterCount from "@/components/FilterCount";
import SearchField, { SEARCH_ABOVE } from "@/components/SearchField";
import WeekLine from "@/components/WeekLine";
import { ListSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import { useApplications } from "@/components/ApplicationsProvider";
import {
  useInterviews,
  type Interview,
  type InterviewStatus,
  type InterviewType,
} from "@/components/InterviewsProvider";
import useLeavingItem from "@/hooks/useLeavingItem";
import useNewIds from "@/hooks/useNewIds";
import useSavedId from "@/hooks/useSavedId";
import useStatusSave from "@/hooks/useStatusSave";
import ExpandableText from "@/components/ExpandableText";
import { isInterviewStage } from "@/lib/applicationStatus";
import { daysBetween, formatTime, isInterviewOver, relativeDay } from "@/lib/nextSteps";

const INTERVIEW_STATUSES: InterviewStatus[] = ["Scheduled", "Completed", "Cancelled"];
const INTERVIEW_TYPES: InterviewType[] = ["Video", "Phone", "On-site"];

const emptyForm = {
  applicationId: "",
  date: "",
  time: "",
  type: "Video" as InterviewType,
  location: "",
  status: "Scheduled" as InterviewStatus,
  notes: "",
};
type InterviewForm = typeof emptyForm;
type FormErrors = Partial<Record<"applicationId" | "date" | "time", string>>;

function validate(form: InterviewForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.applicationId) errors.applicationId = "Choose the application this interview is for.";
  if (!form.date) errors.date = "Enter the interview date.";
  if (!form.time) errors.time = "Enter the start time.";
  return errors;
}

function meetingUrl(location: string) {
  try {
    const url = new URL(location.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function formatDay(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function InterviewsPage() {
  const {
    interviews,
    createInterview,
    updateInterview,
    updateInterviewStatus,
    deleteInterview,
    isLoading: interviewsLoading,
    error: interviewsError,
  } = useInterviews();
  const { applications, isLoading: applicationsLoading } = useApplications();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [attempted, setAttempted] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [saving, setSaving] = useState(false);
  const [interviewToDelete, setInterviewToDelete] = useState<Interview | null>(null);
  const [pastOpen, setPastOpen] = useState<boolean | null>(null);
  const [savedId, setSavedId] = useSavedId();
  const { rows, leavingId, setLeaving } = useLeavingItem(interviews);
  const { savingIds, saveStatus } = useStatusSave();
  const formRef = useRef<HTMLFormElement>(null);
  const newIds = useNewIds(interviews.map((interview) => interview.id), interviewsLoading);


  const now = new Date();
  const today = now.toLocaleDateString("en-CA");
  const applicationById = useMemo(() => new Map(applications.map((application) => [application.id, application])), [applications]);

  const applicationsReadyToSchedule = useMemo(() => {
    const withInterviews = new Set(interviews.map((interview) => interview.applicationId));
    return applications.filter((application) => isInterviewStage(application.status) && !withInterviews.has(application.id));
  }, [applications, interviews]);

  const filteredInterviews = useMemo(
    () =>
      rows
        .filter((interview) => {
          const text = `${interview.company} ${interview.position} ${interview.location}`.toLowerCase();
          return text.includes(search.toLowerCase()) && (statusFilter === "All" || interview.status === statusFilter);
        })
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [rows, search, statusFilter],
  );

  const upcoming = filteredInterviews.filter((interview) => interview.status === "Scheduled" && interview.date >= today);
  const past = filteredInterviews.filter((interview) => !(interview.status === "Scheduled" && interview.date >= today)).reverse();
  const filtersActive = interviews.length > 0 && (search !== "" || statusFilter !== "All");
  const shownCount = filteredInterviews.filter((interview) => interview.id !== leavingId).length;
  // The next interview gets a ticket. While filtering, every match is a plain row.
  const isOver = (interview: Interview) => isInterviewOver(interview, now);
  const ticket = filtersActive ? undefined : upcoming.find((interview) => !isOver(interview));
  const earlierToday = filtersActive ? [] : upcoming.filter(isOver);
  const later = upcoming.filter((interview) => interview !== ticket && !earlierToday.includes(interview));
  const pastIsOpen = pastOpen ?? upcoming.length === 0;
  const showTools = interviews.length > SEARCH_ABOVE;

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
  }

  function openAddModal(applicationId?: string) {
    setEditingId(null);
    setForm({ ...emptyForm, applicationId: applicationId ?? applicationsReadyToSchedule[0]?.id ?? "" });
    setAttempted(false);
    setRequestError("");
    setShowModal(true);
  }

  function openEditModal(interview: Interview) {
    setEditingId(interview.id);
    setForm({
      applicationId: interview.applicationId,
      date: interview.date,
      time: interview.time,
      type: interview.type,
      location: interview.location,
      status: interview.status,
      notes: interview.notes,
    });
    setAttempted(false);
    setRequestError("");
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setAttempted(false);
    setRequestError("");
  }

  const errors = attempted ? validate(form) : {};

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (Object.keys(validate(form)).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    setSaving(true);
    setRequestError("");
    try {
      const interviewData = { ...form, location: form.location.trim(), notes: form.notes.trim() };
      if (editingId !== null) {
        await updateInterview(editingId, interviewData);
        setSavedId(editingId);
        toast("Interview updated.");
      } else {
        await createInterview(interviewData);
        toast("Interview scheduled.");
      }
      closeModal();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "The interview could not be saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(interview: Interview, status: InterviewStatus) {
    try {
      await updateInterviewStatus(interview.id, status);
      toast(`${interview.company} interview marked ${status.toLowerCase()}.`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "The status could not be changed. Try again.", "error");
    }
  }

  async function confirmDeleteInterview() {
    if (!interviewToDelete) return;
    setLeaving(interviewToDelete);
    try {
      await deleteInterview(interviewToDelete.id);
      toast("Interview deleted.");
    } catch (error) {
      setLeaving(null);
      toast(error instanceof Error ? error.message : "The interview could not be deleted. Try again.", "error");
    }
    setInterviewToDelete(null);
  }

  function renderActions(interview: Interview) {
    const link = interview.status === "Scheduled" ? meetingUrl(interview.location) : null;
    const name = `the ${interview.company} interview on ${formatDay(interview.date)}`;

    return (
      <div className="app-interview-actions">
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="app-button-primary">
            Join meeting <ExternalLink size={14} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
        <select
          aria-label={`Status for ${name}`}
          value={interview.status}
          disabled={savingIds.includes(interview.id)}
          aria-busy={savingIds.includes(interview.id)}
          onChange={(event) => {
            const status = event.target.value as InterviewStatus;
            void saveStatus(interview.id, event.target, () => updateStatus(interview, status));
          }}
          className="form-input min-h-11 text-sm"
        >
          {INTERVIEW_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <button type="button" aria-label={`Edit ${name}`} onClick={() => openEditModal(interview)} className="app-button-secondary max-lg:min-h-11">Edit</button>
        <ActionMenu
          label={`More actions for ${name}`}
          buttonClassName="app-icon-button max-lg:!h-11 max-lg:!w-11"
          items={[{ label: "Delete interview", icon: Trash2, tone: "danger", onSelect: () => setInterviewToDelete(interview) }]}
        />
      </div>
    );
  }

  function renderDetails(interview: Interview) {
    const link = meetingUrl(interview.location);
    const application = applicationById.get(interview.applicationId);

    return (
      <>
        <p className="text-sm text-[#5e5a52] [overflow-wrap:anywhere]">
          {interview.position}, {interview.type.toLowerCase()} interview
          {application && <span className="block">Application: {application.status.toLowerCase()}</span>}
          {interview.location && !link && <span className="block">{interview.location}</span>}
          {/* A scheduled interview has the Join meeting button instead. */}
          {link && interview.status !== "Scheduled" && (
            <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center font-medium text-[#1e3369] underline underline-offset-4 max-md:min-h-11">
              Meeting link<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </p>
        {interview.notes && <div className="mt-2 max-w-[60ch] text-sm"><ExpandableText text={interview.notes} collapsedLines={3} /></div>}
      </>
    );
  }

  function motionOf(id: string) {
    return id === leavingId ? "app-item-leaving" : id === savedId ? "app-item-saved" : newIds.has(id) ? "app-item-new" : "";
  }

  function renderInterview(interview: Interview) {
    return (
      <li key={interview.id} inert={interview.id === leavingId}>
        <article aria-labelledby={`interview-${interview.id}-title`} className={`app-interview-row ${motionOf(interview.id)}`}>
          <time dateTime={`${interview.date}T${interview.time}`}>
            <span>{interview.date >= today ? relativeDay(interview.date, today) : formatDay(interview.date)}</span>
            <b>{formatTime(interview.time)}</b>
          </time>
          <div className="min-w-0">
            <h3 id={`interview-${interview.id}-title`} className="font-semibold [overflow-wrap:anywhere]">{interview.company}</h3>
            {renderDetails(interview)}
          </div>
          {renderActions(interview)}
        </article>
      </li>
    );
  }

  function renderTicket(interview: Interview) {
    const days = daysBetween(today, interview.date);
    const isSoon = days < 7;
    const day = new Date(`${interview.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });

    return (
      <article
        key={interview.id}
        aria-labelledby="ticket-title"
        inert={interview.id === leavingId}
        className={`app-ticket ${motionOf(interview.id)}`}
        data-overlap={!showTools}
      >
        <time dateTime={`${interview.date}T${interview.time}`} className="app-ticket-stub">
          <span>{isSoon ? relativeDay(interview.date, today) : `In ${days} days`}</span>
          {/* Soon, the time matters most. Later, the date does. */}
          <b>{isSoon ? formatTime(interview.time) : formatDay(interview.date)}</b>
          <span>{day}, {isSoon ? formatDay(interview.date) : formatTime(interview.time)}</span>
        </time>
        <div className="app-ticket-body">
          <div>
            <h2 id="ticket-title" className="font-display text-[1.5625rem] leading-tight [overflow-wrap:anywhere]">{interview.company}</h2>
            {renderDetails(interview)}
          </div>
          {renderActions(interview)}
        </div>
      </article>
    );
  }

  const loading = (interviewsLoading || applicationsLoading) && interviews.length === 0;
  const next = upcoming.find((interview) => interview.id !== leavingId && !isOver(interview));
  const summary = next ? `Next: ${next.company}, ${relativeDay(next.date, today).replace(/^To(?=day|morrow)/, "to")} at ${formatTime(next.time)}` : "Nothing scheduled";

  return (
    <>
      <WorkspacePage
        title="Interviews"
        description={loading ? "Loading…" : interviewsError && interviews.length === 0 ? undefined : <FilterCount summary={summary} shown={shownCount} total={interviews.length} active={filtersActive} onClear={clearFilters} />}
        overlap
        line={interviews.length > 0 && <WeekLine interviews={interviews} today={today} />}
        action={
          <button
            type="button"
            onClick={() => openAddModal()}
            disabled={applications.length === 0}
            aria-describedby={applications.length === 0 ? "interviews-add-hint" : undefined}
            className="app-band-action"
          >
            <Plus size={18} aria-hidden="true" />
            <span>Schedule interview</span>
          </button>
        }
        hint={
          applications.length === 0 ? (
            <DisabledActionHint
              id="interviews-add-hint"
              message="Requires a tracked application first."
              actionLabel="Go to applications"
              href="/applications"
            />
          ) : undefined
        }
      >
        {interviewsError && <p role="alert" className="app-notice-error">{interviewsError}</p>}
        {loading && <ListSkeleton rows={3} label="Loading interviews" />}

        {!loading && (
          <div className="space-y-4">
            {showTools && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <SearchField label="Search interviews" placeholder="Search company, role, or location" value={search} onChange={setSearch} />
                <select aria-label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="form-input sm:w-44">
                  <option value="All">All statuses</option>
                  {INTERVIEW_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </div>
            )}

            {ticket && renderTicket(ticket)}

            {!filtersActive && !interviewsLoading && !interviewsError && applicationsReadyToSchedule.length > 0 && (
              <ul className="app-surface divide-y divide-[var(--rule)]" aria-label="Ready to schedule">
                {applicationsReadyToSchedule.map((application) => (
                  <li key={application.id} className="flex items-center justify-between gap-3.5 px-[1.125rem] py-4 sm:px-6">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <h3 className="font-semibold">{application.company} has no interview date yet</h3>
                      <p className="text-sm text-[#5e5a52]">{application.position}</p>
                    </div>
                    <button type="button" aria-label={`Schedule interview with ${application.company}`} onClick={() => openAddModal(application.id)} className="app-button-secondary shrink-0 max-md:min-h-11">Schedule</button>
                  </li>
                ))}
              </ul>
            )}

            {!interviewsLoading && rows.length === 0 && !interviewsError && (
              <div className="app-empty-state">
                <h2 className="app-section-title">No interviews yet</h2>
                <p className="mx-auto mt-2 max-w-md text-[0.9375rem] text-[#5e5a52]">
                  {applications.length === 0
                    ? "Interviews belong to an application. Track an application first."
                    : "Record each interview’s date, format, and preparation notes."}
                </p>
                {applications.length === 0 ? (
                  <Link href="/applications" className="app-button-secondary mt-5">Go to applications</Link>
                ) : (
                  <button type="button" onClick={() => openAddModal()} className="app-button-secondary mt-5">
                    <Plus size={17} aria-hidden="true" />Schedule an interview
                  </button>
                )}
              </div>
            )}

            {rows.length > 0 && filteredInterviews.length === 0 && (
              <div className="app-empty-state"><p className="font-medium">No interviews match</p></div>
            )}

            {rows.length > 0 && !filtersActive && !ticket && applicationsReadyToSchedule.length === 0 && (
              <p className="app-card font-semibold">No interviews scheduled</p>
            )}

            {earlierToday.length > 0 && (
              <section aria-labelledby="earlier-title">
                <h2 id="earlier-title" className="app-section-title mb-3 mt-6">Earlier today</h2>
                <ul className="app-surface divide-y divide-[var(--rule)]">{earlierToday.map(renderInterview)}</ul>
              </section>
            )}

            {later.length > 0 && (
              <section aria-labelledby="later-title">
                <h2 id="later-title" className={filtersActive ? "sr-only" : "app-section-title mb-3 mt-6"}>{filtersActive ? "Scheduled" : "After that"}</h2>
                <ul className="app-surface divide-y divide-[var(--rule)]">{later.map(renderInterview)}</ul>
              </section>
            )}

            {past.length > 0 && (
              <CollapsibleTray
                title="Past and cancelled"
                count={past.length}
                defaultOpen={filtersActive || pastIsOpen}
                onToggle={(open) => { if (!filtersActive && open !== pastIsOpen) setPastOpen(open); }}
              >
                <ul className="app-surface divide-y divide-[var(--rule)]">{past.map(renderInterview)}</ul>
              </CollapsibleTray>
            )}
          </div>
        )}
      </WorkspacePage>

      <Modal
        open={showModal}
        onClose={closeModal}
        busy={saving}
        title={editingId !== null ? "Edit interview" : "Schedule interview"}
        description="When it is, how it happens, and how to prepare."
      >
        <form ref={formRef} noValidate onSubmit={handleSubmit} className="app-modal-form">
          <div className="app-modal-body space-y-5">
            <FormField id="interview-application" label="Application" required error={errors.applicationId}>
              <select
                {...fieldProps("interview-application", errors.applicationId)}
                data-autofocus
                disabled={editingId !== null}
                value={form.applicationId}
                onChange={(event) => setForm({ ...form, applicationId: event.target.value })}
                className="form-input"
              >
                <option value="">{applications.length === 0 ? "No applications yet" : "Choose an application"}</option>
                {applications.map((application) => (
                  <option key={application.id} value={application.id}>{application.position} at {application.company}</option>
                ))}
              </select>
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField id="interview-date" label="Date" required error={errors.date}>
                <input {...fieldProps("interview-date", errors.date)} type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} className="form-input" />
              </FormField>
              <FormField id="interview-time" label="Time" required error={errors.time}>
                <input {...fieldProps("interview-time", errors.time)} type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} className="form-input" />
              </FormField>
              <FormField id="interview-type" label="Format">
                <select id="interview-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as InterviewType })} className="form-input">
                  {INTERVIEW_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </FormField>
              <FormField id="interview-status" label="Status">
                <select id="interview-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as InterviewStatus })} className="form-input">
                  {INTERVIEW_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </FormField>
            </div>
            <FormField id="interview-location" label="Location or meeting link" hint="Paste a https:// link to get a Join meeting button.">
              <input
                {...fieldProps("interview-location", undefined, true)}
                value={form.location}
                onChange={(event) => setForm({ ...form, location: event.target.value })}
                className="form-input"
              />
            </FormField>
            <FormField id="interview-notes" label="Preparation notes">
              <textarea
                id="interview-notes"
                rows={5}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Who you’re meeting, what to prepare, how it went"
                className="form-input resize-y"
              />
            </FormField>
          </div>
          {requestError && <p role="alert" className="app-notice-error">{requestError}</p>}
          <div className="app-modal-footer">
            <button type="button" onClick={closeModal} disabled={saving} className="app-button-secondary">Cancel</button>
            <button type="submit" disabled={saving} aria-busy={saving} className="app-button-primary">
              {saving && <span className="app-spinner !border-white/30 !border-t-white" aria-hidden="true" />}
              {editingId !== null ? "Save changes" : "Schedule interview"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={interviewToDelete !== null}
        title="Delete this interview?"
        description={interviewToDelete && (
          <p>
            The {interviewToDelete.type.toLowerCase()} interview with {interviewToDelete.company} and its notes will be permanently deleted. The application stays. This can’t be undone.
          </p>
        )}
        confirmLabel="Delete interview"
        onCancel={() => setInterviewToDelete(null)}
        onConfirm={confirmDeleteInterview}
      />
    </>
  );
}
