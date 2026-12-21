"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import ActionMenu from "@/components/ActionMenu";
import ConfirmModal from "@/components/ConfirmModal";
import Modal from "@/components/Modal";
import WorkspacePage from "@/components/WorkspacePage";
import MaterialsSwitcher from "@/components/MaterialsSwitcher";
import {
  useSkills,
  type Proficiency,
  type Skill,
  type SkillCategory,
} from "@/components/SkillsProvider";
import FilterCount from "@/components/FilterCount";
import LevelSteps, { PROFICIENCY_LEVELS } from "@/components/LevelSteps";
import SearchField, { SEARCH_ABOVE } from "@/components/SearchField";
import ExpandableText from "@/components/ExpandableText";
import SharedFormField, { fieldProps, focusFirstInvalid } from "@/components/FormField";
import { ListSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import useLeavingItem from "@/hooks/useLeavingItem";
import useNewIds from "@/hooks/useNewIds";
import useSavedId from "@/hooks/useSavedId";

const categories: SkillCategory[] = ["Programming", "Frameworks", "Databases", "Tools", "Soft Skills", "Other"];

const emptyForm = {
  name: "",
  category: "Programming" as SkillCategory,
  proficiency: "Beginner" as Proficiency,
  yearsExperience: "0",
  notes: "",
};

type SkillGroup = { category: SkillCategory; items: Skill[] };

/** Splits the categories over two columns of about the same length, keeping their order. */
function splitGroups(groups: SkillGroup[]) {
  // A heading takes about as much room as one row.
  const size = (part: SkillGroup[]) => part.reduce((total, { items }) => total + items.length + 1, 0);
  const uneven = (at: number) => Math.abs(size(groups.slice(0, at)) - size(groups.slice(at)));
  let cut = 1;
  for (let index = 2; index < groups.length; index += 1) {
    if (uneven(index) < uneven(cut)) cut = index;
  }
  return [groups.slice(0, cut), groups.slice(cut)].filter((part) => part.length > 0);
}

export default function SkillsPage() {
  const { skills, createSkill, updateSkill, deleteSkill: removeSkill, isLoading, error: skillsError } = useSkills();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [level, setLevel] = useState<Proficiency | null>(null);
  const [savedId, setSavedId] = useSavedId();
  const { rows, leavingId, setLeaving } = useLeavingItem(skills);
  const newIds = useNewIds(skills.map((skill) => skill.id), isLoading);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [pageError, setPageError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"name" | "years", string>>>({});
  const toast = useToast();
  const setNotice = (text: string) => toast(text);
  const [saving, setSaving] = useState(false);
  const [skillToDelete, setSkillToDelete] = useState<Skill | null>(null);


  const filteredSkills = useMemo(
    () =>
      rows
        .filter((skill) => {
          const text = `${skill.name} ${skill.category} ${skill.notes}`.toLowerCase();
          return (
            text.includes(search.toLowerCase()) &&
            (categoryFilter === "All" || skill.category === categoryFilter) &&
            (level === null || skill.proficiency === level)
          );
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
    [rows, search, categoryFilter, level],
  );

  const groups = categories
    .map((category) => ({ category, items: filteredSkills.filter((skill) => skill.category === category) }))
    .filter((group) => group.items.length > 0);
  const filtersActive = skills.length > 0 && (search !== "" || categoryFilter !== "All" || level !== null);
  const shownCount = filteredSkills.filter((skill) => skill.id !== leavingId).length;

  function clearFilters() {
    setSearch("");
    setCategoryFilter("All");
    setLevel(null);
  }

  function openAddModal() {
    setError("");
    setFieldErrors({});
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  }

  function openEditModal(skill: Skill) {
    setError("");
    setFieldErrors({});
    setEditingId(skill.id);
    setForm({
      name: skill.name,
      category: skill.category,
      proficiency: skill.proficiency,
      yearsExperience: String(skill.yearsExperience),
      notes: skill.notes,
    });
    setShowModal(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = form.name.trim();
    // The database stores whole years, so fractional values are rejected rather than silently rounded.
    const years = Number(form.yearsExperience);
    const errors: typeof fieldErrors = {};
    if (!name) errors.name = "Enter a skill name, for example “TypeScript”.";
    if (!form.yearsExperience.trim() || !Number.isInteger(years) || years < 0 || years > 60) {
      errors.years = "Enter whole years from 0 to 60.";
    }
    setFieldErrors(errors);
    setError("");
    if (Object.keys(errors).length > 0) {
      focusFirstInvalid(event.currentTarget);
      return;
    }

    const skillData = { name, category: form.category, proficiency: form.proficiency, yearsExperience: years, notes: form.notes.trim() };

    setSaving(true);
    try {
      if (editingId !== null) {
        await updateSkill(editingId, skillData);
        setSavedId(editingId);
      } else await createSkill(skillData);
      setNotice(editingId !== null ? `Saved changes to ${name}.` : `Added ${name}.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The skill could not be saved. Try again.");
      return;
    } finally {
      setSaving(false);
    }

    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function confirmDeleteSkill() {
    if (!skillToDelete) return;
    setLeaving(skillToDelete);
    try {
      await removeSkill(skillToDelete.id);
      setNotice(`Deleted ${skillToDelete.name}.`);
    } catch (requestError) {
      setLeaving(null);
      setPageError(requestError instanceof Error ? requestError.message : "The skill could not be deleted. Try again.");
    }
    setSkillToDelete(null);
  }

  function renderSkill(skill: Skill) {
    const isLeaving = skill.id === leavingId;
    const motion = isLeaving ? "app-item-leaving" : skill.id === savedId ? "app-item-saved" : newIds.has(skill.id) ? "app-item-new" : "";
    const rank = PROFICIENCY_LEVELS.indexOf(skill.proficiency);

    return (
      <li key={skill.id} inert={isLeaving}>
        <div className={`app-skill-row ${motion}`}>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold hyphens-auto [overflow-wrap:anywhere]">{skill.name}</h3>
            <p className="text-sm text-[#5e5a52]">{skill.proficiency}</p>
          </div>
          <span className="app-level-bars" aria-hidden="true">
            {PROFICIENCY_LEVELS.map((name, index) => <i key={name} data-on={index <= rank} />)}
          </span>
          <p className="app-skill-years">
            <b>{skill.yearsExperience}</b>
            <span className="max-sm:hidden"> {skill.yearsExperience === 1 ? "year" : "years"}</span>
            <span className="sm:hidden">y</span>
          </p>
          <button type="button" aria-label={`Edit ${skill.name}`} onClick={() => openEditModal(skill)} className="app-button-secondary max-lg:min-h-11">Edit</button>
          <ActionMenu
            label={`More actions for ${skill.name}`}
            buttonClassName="app-icon-button max-lg:!h-11 max-lg:!w-11"
            items={[{ label: "Delete skill", icon: Trash2, tone: "danger", onSelect: () => setSkillToDelete(skill) }]}
          />
          {skill.notes && <div className="w-full max-w-[60ch] text-sm"><ExpandableText text={skill.notes} /></div>}
        </div>
      </li>
    );
  }

  return (
    <>
      <WorkspacePage
        title="Skills"
        description={isLoading && skills.length === 0 ? "Loading…" : skillsError && skills.length === 0 ? undefined : <FilterCount summary={`${skills.length} ${skills.length === 1 ? "skill" : "skills"}`} shown={shownCount} total={skills.length} active={filtersActive} onClear={clearFilters} />}
        line={skills.length > 0 && <LevelSteps skills={skills} selected={level} onSelect={setLevel} />}
        switcher={<MaterialsSwitcher />}
        action={
          <button type="button" onClick={openAddModal} className="app-band-action">
            <Plus size={18} aria-hidden="true" />
            <span>Add skill</span>
          </button>
        }
      >
        {isLoading && skills.length === 0 && <ListSkeleton rows={4} label="Loading skills" />}
        {skillsError && <p role="alert" className="app-notice-error">{skillsError}</p>}
        {pageError && <p role="alert" className="app-notice-error">{pageError}</p>}

        {!isLoading && rows.length === 0 && !skillsError && (
          <div className="app-empty-state">
            <h2 className="app-section-title">No skills yet</h2>
            <p className="mx-auto mt-2 max-w-md text-[0.9375rem] text-slate-500">
              List the languages, tools, and strengths you bring. You can then attach them to each resume.
            </p>
            <button type="button" onClick={openAddModal} className="app-button-secondary mt-5">
              <Plus size={17} aria-hidden="true" />Add your first skill
            </button>
          </div>
        )}

        {rows.length > 0 && (
          <>
            {skills.length > SEARCH_ABOVE && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <SearchField label="Search skills" placeholder="Search skills or notes" value={search} onChange={setSearch} />
                <select aria-label="Category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="form-input sm:w-44">
                  <option value="All">All categories</option>
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </div>
            )}

            {groups.length === 0 && (
              <div className="app-empty-state"><p className="font-medium">No skills match</p></div>
            )}

            <div className={`grid grid-cols-1 items-start gap-x-4 gap-y-6 ${groups.length > 1 ? "lg:grid-cols-2" : ""}`}>
              {splitGroups(groups).map((part) => (
                <div key={part[0].category} className="min-w-0 space-y-6">
                  {part.map(({ category, items }) => (
                    <section key={category} aria-labelledby={`category-${category}`}>
                      <h2 id={`category-${category}`} className="app-section-title mb-3">{category}</h2>
                      <ul className="app-surface divide-y divide-[var(--rule)]">{items.map(renderSkill)}</ul>
                    </section>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}
      </WorkspacePage>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        busy={saving}
        title={editingId !== null ? "Edit skill" : "Add skill"}
        description="How you’d describe it on a resume."
      >
        <form noValidate onSubmit={handleSubmit} className="app-modal-form">
          <div className="app-modal-body space-y-5">
            <SharedFormField id="skill-name" label="Skill" required error={fieldErrors.name}>
              <input
                {...fieldProps("skill-name", fieldErrors.name)}
                data-autofocus
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="TypeScript"
                className="form-input"
              />
            </SharedFormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Category">
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as SkillCategory })} className="form-input">
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </FormField>
              <FormField label="Proficiency">
                <select value={form.proficiency} onChange={(event) => setForm({ ...form, proficiency: event.target.value as Proficiency })} className="form-input">
                  {PROFICIENCY_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
                </select>
              </FormField>
            </div>
            <SharedFormField id="skill-years" label="Years of experience" required error={fieldErrors.years}>
              <input
                {...fieldProps("skill-years", fieldErrors.years)}
                type="number"
                inputMode="numeric"
                min="0"
                max="60"
                step="1"
                value={form.yearsExperience}
                onChange={(event) => setForm({ ...form, yearsExperience: event.target.value })}
                className="form-input sm:w-32"
              />
            </SharedFormField>
            <FormField label="Notes">
              <textarea
                rows={3}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Where you’ve used it, and what you built"
                className="form-input resize-y"
              />
            </FormField>
          </div>
          {error && <p role="alert" className="app-notice-error">{error}</p>}
          <div className="app-modal-footer">
            <button type="button" onClick={() => setShowModal(false)} disabled={saving} className="app-button-secondary">Cancel</button>
            <button type="submit" disabled={saving} aria-busy={saving} className="app-button-primary">
              {saving && <span className="app-spinner !border-white/30 !border-t-white" aria-hidden="true" />}
              {editingId !== null ? "Save changes" : "Add skill"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={skillToDelete !== null}
        title="Delete this skill?"
        description={skillToDelete && (
          <p>
            “{skillToDelete.name}” will be permanently removed from your skills list. Resumes that list it keep their own copy. This can’t be undone.
          </p>
        )}
        confirmLabel="Delete skill"
        onCancel={() => setSkillToDelete(null)}
        onConfirm={confirmDeleteSkill}
      />
    </>
  );
}

function FormField({ label, required = false, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="app-field-label">
        {label}
        {required ? <span className="font-normal text-slate-500"> (required)</span> : null}
      </span>
      {children}
    </label>
  );
}
