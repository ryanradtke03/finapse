import { lazy, Suspense } from "react";
import { formatWholeMoney } from "../../lib/format";
import { SpendingLegend } from "../charts/SpendingLegend";
import { SAMPLE_SPENDING, SAMPLE_SPENDING_TOTAL } from "./sampleData";

// The chart library is large, so it stays out of the first download.
const SpendingChart = lazy(() =>
  import("../charts/SpendingChart").then((module) => ({
    default: module.SpendingChart,
  })),
);

export function SpendingPreview() {
  return (
    <section
      aria-label="Example spending chart"
      className="flex flex-col gap-6 rounded-panel bg-panel px-5 py-6 md:gap-8 md:rounded-hero-lg md:px-13 md:py-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-[15px] text-muted">
            Spent in the last 30 days
          </span>
          <span className="text-[44px] leading-none font-medium tracking-[-0.05em] md:text-[64px]">
            {formatWholeMoney(SAMPLE_SPENDING_TOTAL)}
          </span>
        </div>
        <SpendingLegend
          currentLabel="Last 30 days"
          previousLabel="30 days before"
        />
      </div>
      <div className="h-60 md:h-[340px]">
        <Suspense fallback={null}>
          <SpendingChart data={SAMPLE_SPENDING} className="h-full" />
        </Suspense>
      </div>
      <span className="text-[13px] text-muted">
        Sample data from the demo account
      </span>
    </section>
  );
}
