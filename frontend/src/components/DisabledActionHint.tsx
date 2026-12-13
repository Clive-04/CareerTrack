import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Visible inline prerequisite guidance for disabled primary CTAs, replacing
 * hover-only title tooltips that are invisible on touch devices.
 */
export default function DisabledActionHint({
  id,
  message,
  actionLabel,
  href,
}: {
  id: string;
  message: string;
  actionLabel: string;
  href: string;
}) {
  return (
    <p id={id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5e5a52]">
      <span>{message}</span>
      <Link href={href} className="inline-flex items-center gap-1 font-semibold text-[#1e3369] hover:text-[#171614] hover:underline">
        {actionLabel}
        <ArrowRight size={12} aria-hidden="true" />
      </Link>
    </p>
  );
}
