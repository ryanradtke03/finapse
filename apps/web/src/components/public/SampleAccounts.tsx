import { formatWholeMoney } from "../../lib/format";
import { IconBadge } from "./IconBadge";
import { SAMPLE_ACCOUNTS } from "./sampleData";

export function SampleAccounts() {
  return (
    <ul className="flex flex-col gap-3">
      {SAMPLE_ACCOUNTS.map(({ name, balance, icon, tone }) => (
        <li
          key={name}
          className="flex items-center gap-3 rounded-card bg-raised px-4.5 py-4 text-[15px]"
        >
          <IconBadge icon={icon} tone={tone} />
          <span className="min-w-0 flex-1">{name}</span>
          <span className={`font-medium ${balance < 0 ? "text-danger" : ""}`}>
            {balance < 0 && "-"}
            {formatWholeMoney(balance)}
          </span>
        </li>
      ))}
    </ul>
  );
}
