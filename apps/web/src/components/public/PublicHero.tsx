import type { ReactNode } from "react";
import { Hills } from "../ui/Hills";
import { PublicHeader } from "./PublicHeader";

// `lg` also scales with window height, so the whole panel shows on landing.
const HEADLINE_SIZES = {
  md: "max-w-[900px] text-[clamp(3.125rem,7vw,6.25rem)]",
  lg: "max-w-[8.1em] text-[clamp(3.375rem,min(8.6vw,13dvh),7.75rem)]",
};

interface PublicHeroProps {
  headline: ReactNode;
  description: string;
  size?: keyof typeof HEADLINE_SIZES;
  actions?: ReactNode;
}

/** The panel that opens every public page, with the site nav inside it. */
export function PublicHero({
  headline,
  description,
  size = "md",
  actions,
}: PublicHeroProps) {
  return (
    <div className="md:px-4 md:pt-4">
      <div className="relative rounded-b-hero bg-panel px-4 pt-3 pb-14 md:rounded-hero-lg md:px-10 md:pt-7 md:pb-28 short:pb-12">
        <Hills />
        <PublicHeader startVariant={actions ? "secondary" : "primary"} />

        <div className="relative flex flex-col items-center gap-5 pt-13 text-center md:gap-7 md:pt-26 short:pt-10">
          <h1 className={`font-display ${HEADLINE_SIZES[size]}`}>{headline}</h1>
          <p className="max-w-[310px] text-[17px] leading-relaxed text-soft md:max-w-[560px] md:text-xl">
            {description}
          </p>
          {actions && (
            <div className="flex flex-col items-center gap-2 pt-3 md:flex-row md:gap-4">
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
