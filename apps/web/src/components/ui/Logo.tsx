import { useId } from "react";

interface LogoMarkProps {
  className?: string;
}

/** The mark: a coin split by an S-shaped cut. Colored by `currentColor`. */
export function LogoMark({ className = "size-8" }: LogoMarkProps) {
  const maskId = useId();

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 text-accent ${className}`}
    >
      <mask
        id={maskId}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="64"
        height="64"
      >
        <rect width="64" height="64" fill="#fff" />
        <path
          d="M70 20H28a6 6 0 0 0 0 12H36a6 6 0 0 1 0 12H-6"
          transform="rotate(-28 32 32)"
          fill="none"
          stroke="#000"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </mask>
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

/** Mark plus wordmark. Wrap it in a link where it should navigate. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-semibold tracking-[-0.05em] text-ink">
      <LogoMark />
      Finapse
    </span>
  );
}
