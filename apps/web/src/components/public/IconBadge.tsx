import type { LucideIcon } from "lucide-react";

const TONES = {
  green: "bg-badge-green text-ink",
  teal: "bg-badge-teal text-ink",
  red: "bg-badge-red text-ink",
  accent: "bg-accent text-on-accent",
};

export type BadgeTone = keyof typeof TONES;

interface IconBadgeProps {
  icon: LucideIcon;
  tone: BadgeTone;
  /** Size, and alignment when set inline with text. */
  className?: string;
}

/** Decorative icon on a colored circle. */
export function IconBadge({
  icon: Icon,
  tone,
  className = "size-9",
}: IconBadgeProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${TONES[tone]} ${className}`}
    >
      <Icon className="size-[45%]" strokeWidth={1.75} />
    </span>
  );
}
