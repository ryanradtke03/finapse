import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useModalDialog } from "../../hooks/useModalDialog";
import { Button, ButtonLink } from "../ui/Button";
import { Hills } from "../ui/Hills";
import { Logo } from "../ui/Logo";
import { NAV_LINKS } from "./links";
import { StartLink } from "./StartLink";

interface MobileMenuProps {
  onClose: () => void;
}

/**
 * Full-screen navigation. A native `<dialog>` like ui/Dialog, for the same
 * focus trap and Escape handling. Mounted means open.
 */
export function MobileMenu({ onClose }: MobileMenuProps) {
  const { user } = useAuth();
  const modal = useModalDialog(onClose);

  return (
    <dialog
      {...modal}
      aria-label="Menu"
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-panel text-ink"
    >
      <div className="relative flex min-h-full flex-col">
        <Hills className="h-1/3" />

        <div className="relative flex items-center justify-between px-4 py-3 md:px-10 md:py-7">
          <Link
            to="/"
            aria-label="Finapse home"
            onClick={onClose}
            className="flex min-h-11 items-center"
          >
            <Logo />
          </Link>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <nav
          aria-label="Main"
          className="relative flex flex-1 flex-col items-center justify-center gap-1 px-5 py-6"
        >
          {NAV_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              onClick={onClose}
              className="flex min-h-19 items-center px-4 font-display text-[54px]"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="relative mx-auto flex w-full max-w-md flex-col gap-2.5 px-4 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <StartLink onClick={onClose} />
          {!user && (
            <ButtonLink to="/login" variant="secondary" onClick={onClose}>
              Log in
            </ButtonLink>
          )}
        </div>
      </div>
    </dialog>
  );
}
