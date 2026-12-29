interface AvatarProps {
  name: string;
  size?: "md" | "lg" | "xl";
  /** Background and text color classes. */
  className?: string;
}

const SIZES = {
  md: "size-8.5 text-xs",
  lg: "size-11 text-[13px]",
  xl: "size-13 text-base",
};

/** First letters of the first and last words. */
function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (words[0][0] + last).toUpperCase();
}

/** Initials in a circle, for people and for banks without a logo. */
export function Avatar({
  name,
  size = "md",
  className = "bg-raised text-ink",
}: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${SIZES[size]} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
