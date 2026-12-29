import { ArrowLeftRight, Clock, CreditCard } from "lucide-react";
import { IconBadge } from "./IconBadge";

const inlineBadge = "mx-[0.06em] size-[0.95em] align-middle";

/** One sentence on what Finapse does, with an icon for each part. */
export function Statement() {
  return (
    <p className="mx-auto max-w-[340px] text-center font-display text-[38px] leading-[1.14] text-balance md:max-w-[640px] md:text-[56px] lg:max-w-[940px] lg:text-[72px]">
      Finapse puts{" "}
      <IconBadge icon={CreditCard} tone="green" className={inlineBadge} /> every
      account in one place,{" "}
      <IconBadge icon={ArrowLeftRight} tone="teal" className={inlineBadge} />{" "}
      sorts what you spend, and{" "}
      <IconBadge icon={Clock} tone="accent" className={inlineBadge} /> warns you
      before you go over.
    </p>
  );
}
