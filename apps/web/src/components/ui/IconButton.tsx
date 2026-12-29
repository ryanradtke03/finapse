import type { ComponentProps } from "react";

interface IconButtonProps extends ComponentProps<"button"> {
  /** Read by screen readers; the icon itself is decorative. */
  label: string;
  /** `filled` sits on a raised circle, `plain` only shows one on hover. */
  variant?: "plain" | "filled";
}

const VARIANTS = {
  plain: "text-muted hover:bg-hover hover:text-ink",
  filled: "bg-raised text-ink hover:bg-raised-hover",
};

/** Round, 44px icon-only button. Pass a lucide icon as the child. */
export function IconButton({
  label,
  variant = "plain",
  type = "button",
  className = "",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
