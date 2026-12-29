import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Hills } from "../ui/Hills";
import { Logo } from "../ui/Logo";

interface AuthLayoutProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}

/** Full-screen panel for the pages outside the app and the public site. */
export function AuthLayout({ title, description, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col md:p-4">
      <div className="relative flex flex-1 flex-col bg-panel px-4 pt-3 pb-10 md:rounded-hero-lg md:px-10 md:py-7 short:pb-3 md:short:py-5">
        <Hills className="h-2/5" />
        {/* Out of the flow on wide screens, so the form gets the full height. */}
        <header className="relative z-10 flex md:absolute md:top-7 md:left-10 md:short:top-5">
          <Link
            to="/"
            aria-label="Finapse home"
            className="flex min-h-11 items-center"
          >
            <Logo />
          </Link>
        </header>
        <main className="relative mx-auto flex w-full max-w-110 flex-1 flex-col items-center gap-6 pt-9 text-center md:justify-center md:pt-0 short:gap-3 short:pt-3 md:short:pt-0">
          <h1 className="font-display text-5xl md:text-[54px] short:text-[40px]">
            {title}
          </h1>
          {description && (
            <p className="leading-relaxed text-muted">{description}</p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
