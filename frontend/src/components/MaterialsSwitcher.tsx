"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useResumes } from "@/components/ResumesProvider";
import { useSkills } from "@/components/SkillsProvider";

/**
 * Direct mobile segmented switcher between Resumes and Skills so users tapping
 * the "Materials" bottom tab never have to open a hidden "More" modal.
 */
export default function MaterialsSwitcher() {
  const pathname = usePathname();
  const { resumes } = useResumes();
  const { skills } = useSkills();
  const onResumes = pathname === "/resumes" || pathname.startsWith("/resumes/");
  const onSkills = pathname === "/skills" || pathname.startsWith("/skills/");

  return (
    <nav
      aria-label="Materials sections"
      className="mb-4 flex gap-1.5 rounded-full border border-[#dfd9ca] bg-[#ebe6da] p-1 text-[#171614] md:hidden"
    >
      <Link
        href="/resumes"
        aria-current={onResumes ? "page" : undefined}
        className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors ${
          onResumes
            ? "bg-white text-[#171614] shadow-sm"
            : "text-[#5e5a52] hover:text-[#171614]"
        }`}
      >
        Resumes
        <span className="tabular-nums text-xs opacity-75">({resumes.length})</span>
      </Link>
      <Link
        href="/skills"
        aria-current={onSkills ? "page" : undefined}
        className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors ${
          onSkills
            ? "bg-white text-[#171614] shadow-sm"
            : "text-[#5e5a52] hover:text-[#171614]"
        }`}
      >
        Skills
        <span className="tabular-nums text-xs opacity-75">({skills.length})</span>
      </Link>
    </nav>
  );
}
