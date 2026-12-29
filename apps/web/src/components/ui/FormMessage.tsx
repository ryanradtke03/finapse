interface FormMessageProps {
  /** Renders nothing when empty. */
  message: string;
  tone?: "error" | "success";
}

/** Outcome of a form submit, announced to screen readers. */
export function FormMessage({ message, tone = "error" }: FormMessageProps) {
  if (!message) return null;

  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`text-sm leading-relaxed ${tone === "error" ? "text-danger" : "text-accent"}`}
    >
      {message}
    </p>
  );
}
