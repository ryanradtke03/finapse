import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { Button, ButtonLink } from "../ui/Button";
import type { ButtonVariant } from "../ui/buttonStyles";
import { Logo } from "../ui/Logo";
import { MobileMenu } from "./MobileMenu";
import { NAV_LINKS } from "./links";
import { StartLink } from "./StartLink";

/** Matches Tailwind's `lg` breakpoint, where the full nav fits. */
const FULL_NAV_QUERY = "(min-width: 64rem)";

interface PublicHeaderProps {
  /** Quieter on pages whose hero already has a primary button. */
  startVariant?: ButtonVariant;
}

export function PublicHeader({ startVariant }: PublicHeaderProps) {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const showFullNav = useMediaQuery(FULL_NAV_QUERY);

  return (
    <header className="relative flex items-center justify-between gap-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
      <Link
        to="/"
        aria-label="Finapse home"
        className="flex min-h-11 items-center justify-self-start"
      >
        <Logo />
      </Link>

      <nav aria-label="Main" className="hidden gap-1 lg:flex">
        {NAV_LINKS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-11 items-center rounded-full px-4 text-[15px] transition-colors duration-150 hover:bg-hover hover:text-ink ${
                isActive ? "text-ink" : "text-soft"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="hidden items-center justify-end gap-2 lg:flex">
        {!user && (
          <ButtonLink to="/login" variant="ghost" size="sm">
            Log in
          </ButtonLink>
        )}
        <StartLink variant={startVariant} size="sm" />
      </div>

      <Button
        variant="secondary"
        size="sm"
        aria-haspopup="dialog"
        className="lg:hidden"
        onClick={() => setMenuOpen(true)}
      >
        Menu
      </Button>
      {menuOpen && !showFullNav && (
        <MobileMenu onClose={() => setMenuOpen(false)} />
      )}
    </header>
  );
}
