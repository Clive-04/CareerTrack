import type { CSSProperties } from "react";
import { focusPage } from "@/lib/focusPage";
import type { Proficiency, Skill } from "@/components/SkillsProvider";

export const PROFICIENCY_LEVELS: Proficiency[] = ["Beginner", "Intermediate", "Advanced", "Expert"];

/** How many skills are at each level. Press one to filter, again to clear. */
export default function LevelSteps({ skills, selected, onSelect }: { skills: Skill[]; selected: Proficiency | null; onSelect: (level: Proficiency | null) => void }) {
  return (
    <ol className="app-level-steps" aria-label="Filter by level">
      {PROFICIENCY_LEVELS.map((level, index) => {
        const count = skills.filter(({ proficiency }) => proficiency === level).length;
        const pressed = selected === level;
        const select = () => {
          onSelect(pressed ? null : level);
          if (count === 0) focusPage(); // the button turns off once cleared
        };
        return (
          <li key={level} style={{ "--i": index } as CSSProperties}>
            <button type="button" aria-pressed={pressed} aria-label={`${level}: ${count}`} disabled={count === 0 && !pressed} onClick={select}>
              <b>{count}</b>
              <span>{level}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
