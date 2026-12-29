import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Avatar } from "../ui/Avatar";
import { Hills } from "../ui/Hills";
import { Logo } from "../ui/Logo";

interface PageHeroProps {
  title: string;
  /**
   * The page's headline number. With one, `title` becomes the small label
   * above it. A ReactNode so a page can pass a Skeleton while loading.
   */
  figure?: ReactNode;
  description?: ReactNode;
  /** Sits above the title, such as a month switcher. */
  lead?: ReactNode;
  /** Main action, top right. Replaces the avatar on phones. */
  action?: ReactNode;
  /** Filters, search, progress and so on. */
  children?: ReactNode;
}

/** The panel that opens every signed-in page. Full-bleed on phones. */
export function PageHero({
  title,
  figure,
  description,
  lead,
  action,
  children,
}: PageHeroProps) {
  const { user } = useAuth();

  return (
    <header className="relative rounded-b-hero bg-panel px-4 pt-3 pb-7 lg:rounded-hero-lg lg:px-10 lg:py-16">
      <Hills />

      <div className="relative mb-7 flex min-h-11 items-center justify-between gap-3 lg:absolute lg:top-7 lg:right-7 lg:mb-0">
        <Link
          to="/dashboard"
          aria-label="Finapse home"
          className="flex min-h-11 items-center lg:hidden"
        >
          <Logo />
        </Link>
        {action ?? (
          <Link to="/settings" aria-label="Your settings" className="lg:hidden">
            <Avatar name={user?.fullName ?? "Account"} size="lg" />
          </Link>
        )}
      </div>

      <div className="relative flex flex-col items-center gap-6.5 lg:gap-9">
        {lead}
        <div className="flex max-w-full flex-col items-center gap-4 text-center lg:gap-6">
          {figure == null ? (
            <h1 className="font-display text-[52px] lg:text-[88px]">{title}</h1>
          ) : (
            <>
              <h1 className="text-[15px] text-muted lg:text-[17px]">{title}</h1>
              {/* Scales with the screen so long figures always fit. */}
              <div className="font-display text-[clamp(2.75rem,16.4vw,5.5rem)] lg:text-[clamp(5.5rem,9vw,8rem)]">
                {figure}
              </div>
            </>
          )}
          {description && (
            <p className="max-w-md text-[15px] leading-relaxed text-soft lg:text-[17px]">
              {description}
            </p>
          )}
        </div>
        {children}
      </div>
    </header>
  );
}

/** Spacing between the panels below a PageHero. */
export function PageBody({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 px-3 pt-3 md:gap-4 md:px-4 md:pt-4 lg:px-0">
      {children}
    </div>
  );
}
