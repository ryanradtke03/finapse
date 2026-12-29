import type { PlaidItem } from "@finapse/types";
import { Avatar } from "../ui/Avatar";

interface BankLogoProps {
  name: string;
  logo: PlaidItem["institutionLogo"];
}

/** Decorative: always shown next to the bank's name. */
export function BankLogo({ name, logo }: BankLogoProps) {
  if (!logo) {
    return (
      <Avatar name={name} size="xl" className="bg-accent-soft text-accent" />
    );
  }
  return (
    <img
      src={`data:image/png;base64,${logo}`}
      alt=""
      className="size-13 shrink-0 rounded-full bg-white object-contain p-2"
    />
  );
}
