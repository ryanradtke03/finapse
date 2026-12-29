import { ClosingCta } from "../components/public/ClosingCta";
import { PublicHero } from "../components/public/PublicHero";
import { PublicLayout } from "../components/public/PublicLayout";

const PARAGRAPHS = [
  "Most finance tools are either too basic to be useful or so complex they gather dust. Finapse sits in the middle. It gives you a real picture of your spending and budgets without the spreadsheet.",
  "Connect your accounts and we do the tedious part: pulling in transactions, sorting them, and showing the trends that matter. You have the final say on every category and budget.",
];

export default function About() {
  return (
    <PublicLayout
      hero={
        <PublicHero
          headline="Personal finance, simplified"
          description="We're building the money app we always wanted: clear, calm, and honest about where your money goes."
        />
      }
    >
      <title>About | Finapse</title>
      <section className="flex flex-col items-center gap-8 md:gap-16">
        <h2 className="max-w-[920px] text-center font-display text-[38px] leading-[1.06] md:text-[56px] lg:text-[72px]">
          Powerful enough to be useful, simple enough to keep using
        </h2>
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          {PARAGRAPHS.map((paragraph) => (
            <p
              key={paragraph}
              className="rounded-panel bg-panel px-5 py-6 leading-relaxed text-soft md:p-8 lg:rounded-panel-lg lg:p-11 lg:text-lg"
            >
              {paragraph}
            </p>
          ))}
        </div>
      </section>
      <ClosingCta />
    </PublicLayout>
  );
}
