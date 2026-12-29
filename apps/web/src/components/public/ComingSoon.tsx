import type { ReactNode } from "react";

interface PlannedFeature {
  title: string;
  description: string;
  /** Contents of a 280 by 120 SVG. */
  art: ReactNode;
}

const PLANNED_FEATURES: PlannedFeature[] = [
  {
    title: "Savings goals",
    description: "Set a target, track progress, and see when you'll reach it.",
    art: (
      <g fill="none" strokeWidth="12">
        <circle cx="140" cy="60" r="48" className="stroke-raised-hover" />
        <circle
          cx="140"
          cy="60"
          r="48"
          pathLength="100"
          strokeDasharray="65 100"
          strokeLinecap="round"
          transform="rotate(-90 140 60)"
          className="stroke-accent"
        />
      </g>
    ),
  },
  {
    title: "Monthly reports",
    description: "See how your habits change from month to month.",
    art: [62, 84, 70, 98, 76, 56].map((height, i, bars) => (
      <rect
        key={height}
        x={16 + i * 44}
        y={116 - height}
        width="28"
        height={height}
        rx="10"
        className={i === bars.length - 1 ? "fill-accent" : "fill-raised-hover"}
      />
    )),
  },
  {
    title: "Investments",
    description: "Track your portfolio alongside your everyday budget.",
    art: (
      <>
        <polyline
          points="8,100 48,88 88,94 128,62 168,70 208,38 272,20"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-accent"
        />
        <circle cx="272" cy="20" r="6" className="fill-accent" />
      </>
    ),
  },
];

export function ComingSoon() {
  return (
    <section className="flex flex-col items-center gap-8 md:gap-16">
      <h2 className="text-center font-display text-[44px] md:text-[80px]">
        More coming soon.
      </h2>
      <div className="grid w-full gap-3 md:grid-cols-3 md:gap-4">
        {PLANNED_FEATURES.map(({ title, description, art }) => (
          <article
            key={title}
            className="flex flex-col gap-3 rounded-card-lg bg-panel px-6 py-6.5 lg:rounded-panel-lg lg:p-8"
          >
            <svg
              viewBox="0 0 280 120"
              aria-hidden="true"
              className="mb-2 h-30 w-full"
            >
              {art}
            </svg>
            <h3 className="font-heading text-[21px] lg:text-[22px]">{title}</h3>
            <p className="text-[15px] leading-relaxed text-muted">
              {description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
