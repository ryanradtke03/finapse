import type { ReactNode } from "react";

interface PanelProps {
  title?: string;
  /** Rendered opposite the title, such as a "View all" link. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** The rounded surface that every section of the app sits on. */
export function Panel({ title, action, className = "", children }: PanelProps) {
  return (
    <section
      className={`min-w-0 rounded-panel bg-panel px-5 py-6 md:rounded-panel-lg md:px-10 md:py-9 ${className}`}
    >
      {(title || action) && (
        <div className="mb-3.5 flex min-h-11 items-center justify-between gap-3 md:mb-5">
          {title && (
            <h2 className="font-heading text-[21px] md:text-[26px]">{title}</h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
