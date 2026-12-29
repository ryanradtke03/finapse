import { formatWholeMoney } from "../../lib/format";
import { ProgressBar } from "../ui/ProgressBar";
import { SAMPLE_BUDGETS } from "./sampleData";

export function SampleBudgets() {
  return (
    <ul className="flex flex-col gap-3">
      {SAMPLE_BUDGETS.map(({ name, spent, limit, nearLimit }) => (
        <li
          key={name}
          className="flex flex-col gap-3.5 rounded-panel bg-raised px-6 py-5.5"
        >
          <span className="font-medium">{name}</span>
          <span
            className={`text-2xl font-medium tracking-[-0.04em] ${nearLimit ? "text-warning" : ""}`}
          >
            {formatWholeMoney(limit - spent)} left
          </span>
          <ProgressBar
            value={spent}
            max={limit}
            color={nearLimit ? "var(--color-warning)" : undefined}
          />
          <span className="text-sm text-muted">
            {formatWholeMoney(spent)} of {formatWholeMoney(limit)}
          </span>
        </li>
      ))}
    </ul>
  );
}
