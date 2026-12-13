import type { CSSProperties, ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  hint?: ReactNode;
};

export default function PageHeader({ title, description, action, hint }: PageHeaderProps) {
  return (
    <header
      className="app-enter flex flex-col justify-between gap-4 pb-2 sm:flex-row sm:items-end"
      style={{ "--i": 0 } as CSSProperties}
    >
      <div className="min-w-0 max-w-3xl">
        <h1 className="font-display text-[2rem] leading-[1.08] text-[#171614] sm:text-[2.5rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[0.9375rem] leading-6 text-[#5e5a52]">{description}</p>
        )}
      </div>

      {(action || hint) && (
        <div className="flex w-full shrink-0 flex-col items-stretch gap-1.5 sm:w-auto sm:items-end">
          {action && (
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto [&>*]:w-full sm:[&>*]:w-auto">
              {action}
            </div>
          )}
          {hint}
        </div>
      )}
    </header>
  );
}
