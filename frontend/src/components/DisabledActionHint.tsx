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
    <p id={id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-[var(--page-soft)]">
      <span>{message}</span>
      <Link href={href} className="inline-flex items-center gap-1 font-semibold max-md:min-h-11 text-[var(--page-ink)] underline underline-offset-2">
        {actionLabel}
        <ArrowRight size={12} aria-hidden="true" />
      </Link>
    </p>
  );
}
