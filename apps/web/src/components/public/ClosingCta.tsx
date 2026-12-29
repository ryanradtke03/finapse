import { StartLink } from "./StartLink";

export function ClosingCta() {
  return (
    <section className="flex flex-col items-center gap-6 text-center md:gap-9">
      <h2 className="max-w-[760px] font-display text-[44px] md:text-[80px]">
        Ready to take control?
      </h2>
      <StartLink size="lg" />
    </section>
  );
}
