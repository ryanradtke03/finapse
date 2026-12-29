import { Link } from "react-router-dom";

interface AuthPromptProps {
  question: string;
  linkLabel: string;
  to: string;
}

/** The line under an auth form that points to a sibling page. */
export function AuthPrompt({ question, linkLabel, to }: AuthPromptProps) {
  return (
    <p className="text-[15px] text-muted">
      {question}{" "}
      <Link
        to={to}
        className="inline-flex min-h-11 items-center text-accent hover:text-accent-hover"
      >
        {linkLabel}
      </Link>
    </p>
  );
}
