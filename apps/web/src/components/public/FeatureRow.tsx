import type { ReactNode } from "react";
import { Hills } from "../ui/Hills";

interface FeatureRowProps {
  title: string;
  description: string;
  /** Example of the feature, shown on a hills panel. */
  children: ReactNode;
}

export function FeatureRow({ title, description, children }: FeatureRowProps) {
  return (
    <section className="grid items-center gap-7 md:grid-cols-[1.05fr_1fr] md:gap-10 lg:gap-24">
      <figure
        aria-label={`${title}, shown with sample data`}
        className="relative flex aspect-square min-w-0 flex-col justify-center rounded-hero bg-panel p-5 lg:rounded-hero-lg lg:p-11"
      >
        <Hills className="h-[45%]" />
        <div className="relative">{children}</div>
      </figure>
      <div className="flex max-w-[424px] flex-col gap-3 px-3 md:gap-4.5 md:px-0">
        <h2 className="font-heading text-3xl lg:text-[42px]">{title}</h2>
        <p className="leading-relaxed text-muted lg:text-lg">{description}</p>
      </div>
    </section>
  );
}
