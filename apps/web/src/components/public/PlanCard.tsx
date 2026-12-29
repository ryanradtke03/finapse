import { Check } from "lucide-react";
import { StartLink } from "./StartLink";

export interface Plan {
  name: string;
  price: string;
  cadence: string;
  description: string;
  features: string[];
  startLabel: string;
  highlighted?: boolean;
}

export function PlanCard({
  name,
  price,
  cadence,
  description,
  features,
  startLabel,
  highlighted = false,
}: Plan) {
  return (
    <article
      className={`flex flex-col gap-5 rounded-card-lg px-6.5 py-7.5 lg:rounded-panel-lg lg:px-9 lg:py-10 ${highlighted ? "bg-panel-accent" : "bg-panel"}`}
    >
      <h2
        className={`text-lg font-semibold ${highlighted ? "text-accent" : ""}`}
      >
        {name}
      </h2>
      <p className="flex items-baseline gap-2.5 text-[15px] text-soft">
        <span className="font-display text-[76px] leading-[0.9] text-ink lg:text-[92px]">
          {price}
        </span>
        {cadence}
      </p>
      <p className="text-[15px] leading-relaxed text-soft">{description}</p>
      <ul className="mb-3 flex flex-col gap-3 text-[15px]">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2.5">
            <Check
              aria-hidden="true"
              className="size-4 shrink-0 text-accent"
              strokeWidth={2.25}
            />
            {feature}
          </li>
        ))}
      </ul>
      <StartLink
        label={startLabel}
        variant={highlighted ? "primary" : "secondary"}
        className="mt-auto w-full"
      />
    </article>
  );
}
