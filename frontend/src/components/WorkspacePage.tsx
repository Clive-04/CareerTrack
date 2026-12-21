import { ViewTransition, type ReactNode } from "react";

type WorkspacePageProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  hint?: ReactNode;
  /** Shown above the title, e.g. the Resumes and Skills switcher on phones. */
  switcher?: ReactNode;
  /** The stage line, in this page's own shape. */
  line?: ReactNode;
  /** Set when the first item is a card, which then overlaps the color area. */
  overlap?: boolean;
  /** Hides the color area below lg, while a phone shows one record. */
  recordOpen?: boolean;
  children: ReactNode;
};

/**
 * Color area and content of a signed-in page. Return it as the page's first
 * element: React only plays enter and exit when no DOM element comes before them.
 */
export default function WorkspacePage({ title, description, action, hint, switcher, line, overlap, recordOpen, children }: WorkspacePageProps) {
  return (
    <>
      <ViewTransition name="page-band" share="page-band" default="none">
        <div className={`app-band ${recordOpen ? "max-lg:hidden" : ""}`} data-overlap={overlap}>
          <div className="app-band-inner">
            {switcher}
            <header className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display text-[1.9375rem] leading-[1.15] sm:text-[2.375rem]">{title}</h1>
                {description && <p className="text-[0.9375rem] text-[var(--page-soft)]">{description}</p>}
              </div>
              {action}
            </header>
            {hint && <div className="mt-2">{hint}</div>}
            {line && <div className="mt-5 sm:mt-6">{line}</div>}
          </div>
        </div>
      </ViewTransition>
      <ViewTransition enter="page-content" exit="page-content" default="none">
        <div className={`app-page space-y-6 ${recordOpen ? "max-lg:!mt-0 max-lg:!pt-6" : ""}`} data-overlap={overlap}>
          {children}
        </div>
      </ViewTransition>
    </>
  );
}
