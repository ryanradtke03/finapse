import type { ReactNode } from "react";

interface LegalSectionProps {
  heading: string;
  children: ReactNode;
}

export function LegalSection({ heading, children }: LegalSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-2xl md:text-3xl">{heading}</h2>
      <p className="leading-relaxed text-muted md:text-lg">{children}</p>
    </section>
  );
}
