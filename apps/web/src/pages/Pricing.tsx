import { PlanCard, type Plan } from "../components/public/PlanCard";
import { PublicHero } from "../components/public/PublicHero";
import { PublicLayout } from "../components/public/PublicLayout";

const PLANS: Plan[] = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    description: "Everything you need to start tracking your money.",
    features: [
      "Connect one bank",
      "Unlimited transactions",
      "Budgets and categories",
      "Monthly reports",
    ],
    startLabel: "Start for free",
  },
  {
    name: "Plus",
    price: "$6",
    cadence: "a month",
    description: "For people getting serious about their goals.",
    features: [
      "Connect unlimited banks",
      "Savings goal tracker",
      "Investment overview",
      "Priority sync",
    ],
    startLabel: "Get Plus",
    highlighted: true,
  },
  {
    name: "Pro",
    price: "$12",
    cadence: "a month",
    description: "Advanced insight for power users.",
    features: [
      "Everything in Plus",
      "Custom categories and rules",
      "Data export",
      "Early access features",
    ],
    startLabel: "Get Pro",
  },
];

export default function Pricing() {
  return (
    <PublicLayout
      hero={
        <PublicHero
          headline="Simple pricing, no surprises"
          description="Start free and upgrade when you're ready. Cancel anytime."
        />
      }
    >
      <title>Pricing | Finapse</title>
      <div className="grid gap-3 md:gap-4 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <PlanCard key={plan.name} {...plan} />
        ))}
      </div>
    </PublicLayout>
  );
}
