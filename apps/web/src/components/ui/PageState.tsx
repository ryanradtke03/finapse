import type { ReactNode } from "react";
import { Button } from "./Button";

interface SkeletonProps {
  /** Size and shape, such as "h-8 w-40". */
  className?: string;
}

/** Placeholder block shown in place of content that is still loading. */
export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-xl bg-track ${className}`}
    />
  );
}

/** Stand-in for a list that is still loading. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="flex flex-col gap-6 py-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="flex items-center justify-between gap-6">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="h-5 w-16" />
        </span>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <p className="text-lg font-medium">{title}</p>
      {description && (
        <p className="max-w-sm text-[15px] leading-relaxed text-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  /** What failed, in plain words: "We couldn't load your budgets". */
  title: string;
  onRetry: () => void;
}

export function ErrorState({ title, onRetry }: ErrorStateProps) {
  return (
    <div role="alert">
      <EmptyState
        title={title}
        description="Check your connection and try again."
        action={
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    </div>
  );
}
