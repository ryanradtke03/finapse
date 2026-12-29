import { PublicHero } from "../components/public/PublicHero";
import { PublicLayout } from "../components/public/PublicLayout";

const UPCOMING_POSTS = [
  {
    topic: "Guides",
    title: "The 50/30/20 rule, explained simply",
    summary:
      "A framework for splitting your income between needs, wants, and savings.",
  },
  {
    topic: "Product",
    title: "How Finapse categorizes your spending",
    summary: "How transactions get sorted, and how you can change them.",
  },
  {
    topic: "Money",
    title: "Building an emergency fund that actually sticks",
    summary: "Small, automatic habits beat big one-off deposits.",
  },
];

export default function Blog() {
  return (
    <PublicLayout
      hero={
        <PublicHero
          headline="Notes on money and clarity"
          description="Practical writing on budgeting and saving. First posts are coming soon."
        />
      }
    >
      <title>Blog | Finapse</title>
      <div className="grid gap-3 md:gap-4 lg:grid-cols-3">
        {UPCOMING_POSTS.map(({ topic, title, summary }) => (
          <article
            key={title}
            className="flex flex-col gap-3.5 rounded-panel bg-panel px-6 py-7 lg:min-h-[340px] lg:rounded-panel-lg lg:p-9"
          >
            <span className="text-sm text-accent">{topic}</span>
            <h2 className="font-heading text-2xl lg:text-[28px]">{title}</h2>
            <p className="mt-auto text-[15px] leading-relaxed text-muted">
              {summary}
            </p>
          </article>
        ))}
      </div>
    </PublicLayout>
  );
}
