"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp, Plus, Search, Star, Trash2, Upload } from "lucide-react";
import ActionMenu from "@/components/ActionMenu";
import ConfirmModal from "@/components/ConfirmModal";
import Modal from "@/components/Modal";
import WorkspacePage from "@/components/WorkspacePage";
import { useResumes, type Resume } from "@/components/ResumesProvider";
import { useSkills } from "@/components/SkillsProvider";
import ExpandableText from "@/components/ExpandableText";
import ExpandableSkillList from "@/components/ExpandableSkillList";
import MaterialsSwitcher from "@/components/MaterialsSwitcher";
import { focusFirstInvalid } from "@/components/FormField";
import { ListSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import { useApplications } from "@/components/ApplicationsProvider";
import FilterCount from "@/components/FilterCount";
import ResumeLines from "@/components/ResumeLines";
import SearchField, { SEARCH_ABOVE } from "@/components/SearchField";
import useLeavingItem from "@/hooks/useLeavingItem";
import useNewIds from "@/hooks/useNewIds";
import useSavedId from "@/hooks/useSavedId";

const emptyForm = {
  name: "",
  targetRole: "",
  fileName: "",
  skills: [] as string[],
  notes: "",
};

function formatDate(date: string) {
  if (!date) return "Not set";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fileType(fileName: string) {
  return fileName.includes(".") ? fileName.split(".").at(-1)!.toUpperCase() : "File";
}

export default function ResumesPage() {
  const { resumes, createResume, updateResume, setAsDefault, deleteResume, downloadResume, extractResume, isLoading, error: resumesError } = useResumes();
  const [savedId, setSavedId] = useSavedId();
  const { rows, leavingId, setLeaving } = useLeavingItem(resumes);
  const newIds = useNewIds(resumes.map((resume) => resume.id), isLoading);
  const [extractingId, setExtractingId] = useState<string | null>(null);
  const { skills: availableSkills, isLoading: skillsLoading } = useSkills();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"name" | "targetRole" | "file", string>>>({});
  const toast = useToast();
  const setNotice = (text: string) => toast(text);
  const { applications, isLoading: applicationsLoading, error: applicationsError } = useApplications();
  // Until applications load, nothing can be said about where a resume was used.
  const usageKnown = !applicationsLoading && !applicationsError;
  const usageByResume = useMemo(() => {
    const counts = new Map<string, number>();
    applications.forEach((application) => {
      if (application.resumeId) counts.set(application.resumeId, (counts.get(application.resumeId) ?? 0) + 1);
    });
    return counts;
  }, [applications]);
  const [resumeToDelete, setResumeToDelete] = useState<Resume | null>(null);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [skillSearch, setSkillSearch] = useState("");


  const filteredAvailableSkills = availableSkills.filter((skill) =>
    skill.name.toLowerCase().includes(skillSearch.toLowerCase()),
  );

  const roles = useMemo(() => {
    return Array.from(
      new Set(resumes.map((resume) => resume.targetRole).filter(Boolean)),
    );
  }, [resumes]);

  const filteredResumes = useMemo(() => {
    return rows.filter((resume) => {
      const searchText =
        `${resume.name} ${resume.targetRole} ${resume.fileName} ${resume.skills.join(" ")}`.toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());
      const matchesRole =
        roleFilter === "All" || resume.targetRole === roleFilter;

      return matchesSearch && matchesRole;
    }).sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || b.updatedAt.localeCompare(a.updatedAt));
  }, [rows, search, roleFilter]);

  function openAddModal() {
    setEditingId(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setMessage("");
    setFieldErrors({});
    setSkillsOpen(false);
    setSkillSearch("");
    setShowModal(true);
  }

  function openEditModal(resume: Resume) {
    setFieldErrors({});
    setEditingId(resume.id);
    setForm({
      name: resume.name,
      targetRole: resume.targetRole,
      fileName: resume.fileName,
      skills: resume.skills,
      notes: resume.notes,
    });
    setSelectedFile(null);
    setMessage("");
    setSkillsOpen(false);
    setSkillSearch("");
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    const errors: typeof fieldErrors = {};
    if (!form.name.trim()) errors.name = "Name this version, for example “Frontend resume”.";
    if (!form.targetRole.trim()) errors.targetRole = "Enter the kind of role this version targets.";
    if (editingId === null && !selectedFile) errors.file = "Choose a PDF or DOCX file to upload.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstInvalid(e.currentTarget);
      return;
    }

    const fileName = selectedFile
      ? selectedFile.name
      : form.fileName.trim();

    setSaving(true);
    setMessage("");
    try {
      const resumeData = { name: form.name.trim(), targetRole: form.targetRole.trim(), fileName, file: selectedFile ?? undefined, skills: form.skills, notes: form.notes.trim() };
      if (editingId !== null) {
        await updateResume(editingId, resumeData);
        setSavedId(editingId);
      } else await createResume(resumeData);
      setNotice(editingId !== null ? `Saved changes to ${resumeData.name}.` : `Uploaded ${resumeData.name}.`);
    } catch (requestError) {
      setMessage(requestError instanceof Error ? requestError.message : "Unable to save resume.");
      return;
    } finally {
      setSaving(false);
    }


    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setMessage("");
  }

  async function confirmDeleteResume() {
    if (!resumeToDelete) return;
    setLeaving(resumeToDelete);
    try {
      await deleteResume(resumeToDelete.id);
      setNotice(`Deleted ${resumeToDelete.name}.`);
      setResumeToDelete(null);
    } catch (e) {
      setLeaving(null);
      setMessage(e instanceof Error ? e.message : "The resume could not be deleted. Try again.");
      setResumeToDelete(null);
    }
  }

  async function downloadResumeInfo(resume: Resume) {
    setMessage("");
    try { await downloadResume(resume); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to download resume."); }
  }

  async function handleExtract(id: string) {
    if (extractingId) return;
    setExtractingId(id);
    setMessage("");
    try { await extractResume(id); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to extract resume text."); }
    finally { setExtractingId(null); }
  }

  const inputClass = "form-input";

  const filtersActive = resumes.length > 0 && (search !== "" || roleFilter !== "All");
  const shownCount = filteredResumes.filter((resume) => resume.id !== leavingId).length;

  function clearFilters() {
    setSearch("");
    setRoleFilter("All");
  }

  async function makeDefault(resume: Resume) {
    setMessage("");
    try {
      await setAsDefault(resume.id);
      setNotice(`${resume.name} is now your default resume.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The default resume could not be changed.");
    }
  }

  return (
    <>
      <WorkspacePage
        title="Resumes"
        description={isLoading && resumes.length === 0 ? "Loading…" : resumesError && resumes.length === 0 ? undefined : <FilterCount summary={`${resumes.length} ${resumes.length === 1 ? "version" : "versions"}`} shown={shownCount} total={resumes.length} active={filtersActive} onClear={clearFilters} />}
        overlap
        line={resumes.length > 0 && usageKnown && <ResumeLines resumes={resumes} applications={applications} />}
        switcher={<MaterialsSwitcher />}
        action={
          <button type="button" onClick={openAddModal} className="app-band-action">
            <Plus size={18} aria-hidden="true" />
            <span>Upload resume</span>
          </button>
        }
      >
        {message && !showModal && <p role="alert" className="app-notice-error">{message}</p>}
        {isLoading && resumes.length === 0 && <ListSkeleton rows={2} label="Loading resumes" />}
        {resumesError && <p role="alert" className="app-notice-error">{resumesError}</p>}

        {!isLoading && rows.length === 0 && !resumesError && (
          <div className="app-empty-state">
            <h2 className="app-section-title">No resumes yet</h2>
            <p className="mx-auto mt-2 max-w-md text-[0.9375rem] text-slate-500">
              Upload a text-based PDF or DOCX. CareerTrack reads its text so you can compare it with your saved jobs.
            </p>
            <button type="button" onClick={openAddModal} className="app-button-secondary mt-5">
              <Upload size={17} aria-hidden="true" />Upload your first resume
            </button>
          </div>
        )}

        {rows.length > 0 && (
          <div className="space-y-4">
            {resumes.length > SEARCH_ABOVE && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <SearchField label="Search resumes" placeholder="Search name, role, file, or skill" value={search} onChange={setSearch} />
                {roles.length > 1 && (
                  <select aria-label="Target role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="form-input sm:w-52">
                    <option value="All">All target roles</option>
                    {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                )}
              </div>
            )}

            {filteredResumes.length === 0 ? (
              <div className="app-empty-state"><p className="font-medium">No resumes match</p></div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filteredResumes.map((resume) => {
                  const uses = usageByResume.get(resume.id) ?? 0;
                  const isLeaving = resume.id === leavingId;
                  const motion = isLeaving ? "app-item-leaving" : newIds.has(resume.id) ? "app-sheet-new" : "";
                  return (
                    <li key={resume.id} inert={isLeaving} className={`app-sheet ${motion}`} data-default={resume.isDefault}>
                      <span aria-hidden="true" className="app-sheet-paper" data-saved={resume.id === savedId} />
                      <article aria-labelledby={`resume-${resume.id}-title`} className="relative flex h-full flex-col">
                        <p className="pr-12 text-[0.8125rem] font-bold text-[#15382c]">{fileType(resume.fileName)}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 pr-6">
                          <h2 id={`resume-${resume.id}-title`} className="font-display text-[1.5625rem] leading-tight [overflow-wrap:anywhere]">{resume.name}</h2>
                          {resume.isDefault && <span className="rounded-full bg-[#e6f0ea] px-2.5 py-0.5 text-[0.8125rem] font-medium text-[#15382c]">Default</span>}
                        </div>
                        <p className="mt-1 text-[0.9375rem] text-[#5e5a52] [overflow-wrap:anywhere]">For {resume.targetRole}</p>

                        {resume.skills.length > 0 && (
                          <div className="mt-4">
                            <h3 className="sr-only">Skills</h3>
                            <ExpandableSkillList skills={resume.skills} />
                          </div>
                        )}
                        <p className="mt-4 text-sm text-[#5e5a52] [overflow-wrap:anywhere]">
                          {resume.fileName}{!resume.hasFile && " (no file uploaded)"}{usageKnown && (uses > 0 ? `, used in ${uses} ${uses === 1 ? "application" : "applications"}` : ", not used yet")}
                          <span className="block">Updated {formatDate(resume.updatedAt)}</span>
                        </p>
                        {resume.notes && <div className="mt-3 max-w-[60ch] text-sm"><ExpandableText text={resume.notes} /></div>}

                        {resume.hasFile && resume.extractionStatus === "ready" && (
                          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#15382c]">
                            <Check size={15} aria-hidden="true" />Ready for analysis
                          </p>
                        )}
                        {resume.hasFile && resume.extractionStatus !== "ready" && (
                          <div className="app-notice-warning mt-4 flex-col !gap-2" aria-live="polite">
                            <p>
                              {resume.extractionStatus === "unavailable"
                                ? "No readable text was found, so this resume can’t be analyzed. The file may be scanned, password-protected, or damaged. Upload a text-based PDF or DOCX instead."
                                : "This file hasn’t been read yet. Extract its text before analyzing it."}
                            </p>
                            <button type="button" disabled={extractingId !== null} onClick={() => handleExtract(resume.id)} className="app-button-amber app-button-compact self-start max-md:min-h-11">
                              {extractingId === resume.id ? "Extracting…" : resume.extractionStatus === "unavailable" ? "Try again" : "Extract text"}
                            </button>
                          </div>
                        )}

                        <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                          <button type="button" onClick={() => downloadResumeInfo(resume)} disabled={!resume.hasFile} className="app-button-secondary max-lg:min-h-11">
                            Download<span className="sr-only"> {resume.name}</span>
                          </button>
                          <button type="button" aria-label={`Edit ${resume.name}`} onClick={() => openEditModal(resume)} className="app-button-secondary max-lg:min-h-11">Edit</button>
                          <ActionMenu
                            label={`More actions for ${resume.name}`}
                            buttonClassName="app-icon-button max-lg:!h-11 max-lg:!w-11"
                            items={[
                              ...(resume.isDefault ? [] : [{ label: "Make default", icon: Star, onSelect: () => makeDefault(resume) }]),
                              { label: "Delete resume", icon: Trash2, tone: "danger" as const, onSelect: () => setResumeToDelete(resume) },
                            ]}
                          />
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </WorkspacePage>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        busy={saving}
        title={editingId !== null ? "Edit resume" : "Upload resume"}
        description={editingId !== null ? "Update details, or replace the file." : "Add a resume version to your library."}
      >
        <form noValidate onSubmit={handleSubmit} className="app-modal-form">
          <div className="app-modal-body space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="resume-name" className="app-field-label">
                  Name<span className="font-normal text-slate-500"> (required)</span>
                </label>
                <input
                  id="resume-name"
                  data-autofocus
                  aria-invalid={fieldErrors.name ? true : undefined}
                  aria-describedby={fieldErrors.name ? "resume-name-error" : undefined}
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    if (fieldErrors.name && e.target.value.trim()) setFieldErrors({ ...fieldErrors, name: undefined });
                  }}
                  placeholder="Frontend resume"
                  className={inputClass}
                />
                {fieldErrors.name && <p id="resume-name-error" className="app-field-error">{fieldErrors.name}</p>}
              </div>
              <div>
                <label htmlFor="resume-role" className="app-field-label">
                  Target role<span className="font-normal text-slate-500"> (required)</span>
                </label>
                <input
                  id="resume-role"
                  aria-invalid={fieldErrors.targetRole ? true : undefined}
                  aria-describedby={fieldErrors.targetRole ? "resume-role-error" : undefined}
                  value={form.targetRole}
                  onChange={(e) => {
                    setForm({ ...form, targetRole: e.target.value });
                    if (fieldErrors.targetRole && e.target.value.trim()) setFieldErrors({ ...fieldErrors, targetRole: undefined });
                  }}
                  placeholder="Frontend Developer"
                  className={inputClass}
                />
                {fieldErrors.targetRole && <p id="resume-role-error" className="app-field-error">{fieldErrors.targetRole}</p>}
              </div>
              <div className="sm:col-span-2">
                <span id="resume-file-label" className="app-field-label">
                  File{editingId === null ? <span className="font-normal text-slate-500"> (required)</span> : null}
                </span>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-slate-300 p-6 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/50 focus-within:border-cyan-600 focus-within:ring-[3px] focus-within:ring-cyan-600/25">
                  <Upload size={24} className="text-indigo-600" aria-hidden="true" />
                  <span className="mt-2 text-sm font-medium text-slate-800">
                    {selectedFile
                      ? selectedFile.name
                      : editingId !== null
                        ? "Choose a replacement file (optional)"
                        : "Choose a PDF or DOCX file"}
                  </span>
                  <span className="mt-1 text-[0.8125rem] text-slate-500">
                    {selectedFile
                      ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
                      : "Browse your files"}
                  </span>
                  <input
                    type="file"
                    aria-labelledby="resume-file-label"
                    aria-describedby={fieldErrors.file ? "resume-file-error" : "resume-file-help"}
                    aria-invalid={fieldErrors.file ? true : undefined}
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      if (file && (!/\.(pdf|docx)$/i.test(file.name) || file.size === 0 || file.size > 10 * 1024 * 1024)) {
                        setFieldErrors({ ...fieldErrors, file: "Choose a PDF or DOCX file that isn’t empty and is 10 MB or smaller." });
                        e.target.value = "";
                        setSelectedFile(null);
                        return;
                      }
                      setFieldErrors({ ...fieldErrors, file: undefined });
                      setSelectedFile(file);
                    }}
                  />
                </label>
                {fieldErrors.file ? (
                  <p id="resume-file-error" className="app-field-error">{fieldErrors.file}</p>
                ) : (
                  <p id="resume-file-help" className="app-field-hint">
                    PDF or DOCX, up to 10 MB, stored privately. Scanned documents can’t be read; use a text-based file.
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <span id="resume-skills-label" className="app-field-label">Skills</span>
                {skillsLoading ? (
                  <p className="text-sm text-gray-500">Loading your skills...</p>
                ) : availableSkills.length === 0 ? (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                    Add skills from the Skills page before assigning them to a resume.
                  </p>
                ) : (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSkillsOpen((open) => !open)}
                      aria-expanded={skillsOpen}
                      aria-labelledby="resume-skills-label"
                      className="form-input flex min-h-11 items-center justify-between !py-1.5 !pr-1.5 text-left"
                    >
                      <span className="flex min-w-0 flex-wrap gap-2">
                        {form.skills.length > 0 ? (
                          form.skills.map((skill) => (
                            <span key={skill} className="break-words rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[0.8125rem] text-slate-700">
                              {skill}
                            </span>
                          ))
                        ) : <span className="text-slate-500">Choose skills</span>}
                      </span>
                      <span aria-hidden="true" className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center text-slate-500">
                        {skillsOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                      </span>
                    </button>
                    {skillsOpen && (
                      <div className="absolute z-10 mt-1 w-full rounded-[var(--radius-card)] border border-[#dfd9ca] bg-white p-2 shadow-[var(--shadow-raised)]">
                        <div className="relative">
                          <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                          />
                          <input
                            autoFocus
                            aria-label="Search skills"
                            value={skillSearch}
                            onChange={(event) => setSkillSearch(event.target.value)}
                            placeholder="Search skills"
                            className="form-input !pl-9"
                          />
                        </div>
                        <div className="mt-2 max-h-44 overflow-y-auto">
                          {filteredAvailableSkills.length === 0 ? (
                            <p className="p-3 text-sm text-gray-500">No matching skills.</p>
                          ) : (
                            filteredAvailableSkills.map((skill) => {
                              const selected = form.skills.includes(skill.name);
                              return (
                                <button
                                  key={skill.id}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() =>
                                    setForm({
                                      ...form,
                                      skills: selected
                                        ? form.skills.filter((name) => name !== skill.name)
                                        : [...form.skills, skill.name],
                                    })
                                  }
                                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${selected ? "bg-indigo-50 font-medium text-indigo-800" : "text-slate-700 hover:bg-slate-50"}`}
                                >
                                  <span>{skill.name}</span>
                                  {selected && <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-100 text-indigo-700"><Check size={14} strokeWidth={3} /></span>}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="resume-notes" className="app-field-label">Notes</label>
                <textarea
                  id="resume-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                  placeholder="Describe what this resume focuses on..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>
          {message && <p role="alert" className="app-notice-error">{message}</p>}
          <div className="app-modal-footer">
            <button
              type="button"
              disabled={saving}
            onClick={() => setShowModal(false)}
              className="app-button-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className="app-button-primary"
            >
              {saving && <span className="app-spinner !border-white/30 !border-t-white" aria-hidden="true" />}
              {saving ? "Uploading and reading…" : editingId !== null ? "Save changes" : "Upload resume"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={resumeToDelete !== null}
        title="Delete this resume?"
        description={resumeToDelete && (
          <p>
            “{resumeToDelete.name}” and its uploaded file will be permanently deleted. Applications that used it will show no resume. Past analyses keep their results. This can’t be undone.
          </p>
        )}
        confirmLabel="Delete resume"
        onCancel={() => setResumeToDelete(null)}
        onConfirm={confirmDeleteResume}
      />
    </>
  );
}
