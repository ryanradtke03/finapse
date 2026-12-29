import type { ComponentProps } from "react";
import { useAuth } from "../../context/AuthContext";
import { DEMO_MODE } from "../../lib/config";
import { ButtonLink } from "../ui/Button";
import { DEMO_PATH } from "./links";

interface StartLinkProps extends Omit<
  ComponentProps<typeof ButtonLink>,
  "to" | "children"
> {
  /** Shown when the link leads to signup. */
  label?: string;
}

/**
 * The site's main call to action. Leads to signup, to the demo where signup is
 * closed, or to the dashboard for people who are already signed in.
 */
export function StartLink({
  label = "Start for free",
  ...props
}: StartLinkProps) {
  const { user } = useAuth();

  if (user) {
    return (
      <ButtonLink to="/dashboard" {...props}>
        Go to dashboard
      </ButtonLink>
    );
  }
  if (DEMO_MODE) {
    return (
      <ButtonLink to={DEMO_PATH} {...props}>
        Try the demo
      </ButtonLink>
    );
  }
  return (
    <ButtonLink to="/signup" {...props}>
      {label}
    </ButtonLink>
  );
}
