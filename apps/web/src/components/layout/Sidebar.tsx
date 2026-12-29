import { ChevronDown, Settings } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Avatar } from "../ui/Avatar";
import { Logo } from "../ui/Logo";
import { COMING_SOON, NAV_ITEMS } from "./navigation";

function navLinkStyles({ isActive }: { isActive: boolean }): string {
  return `flex min-h-12 items-center gap-3 rounded-full px-4.5 text-[15px] transition-colors duration-150 ${
    isActive
      ? "bg-accent-soft font-semibold text-accent"
      : "text-soft hover:bg-hover hover:text-ink"
  }`;
}

/** Desktop navigation. Below `lg` the TabBar takes over. */
export function Sidebar() {
  const { user } = useAuth();
  const name = user?.fullName ?? "Account";

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 overflow-y-auto px-4 pt-8 pb-5 lg:flex"
    >
      <Link
        to="/dashboard"
        aria-label="Finapse home"
        className="mb-7 flex min-h-11 items-center px-3.5"
      >
        <Logo />
      </Link>

      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={navLinkStyles}>
          <Icon className="size-4.5" />
          {label}
        </NavLink>
      ))}

      <details className="group mt-5">
        <summary className="flex min-h-11 list-none items-center gap-1.5 rounded-full px-4.5 whitespace-nowrap text-[13px] text-muted hover:bg-hover hover:text-ink [&::-webkit-details-marker]:hidden">
          {COMING_SOON.length} features coming soon
          <ChevronDown className="size-3.5 transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <ul className="px-4.5 text-sm text-muted">
          {COMING_SOON.map((feature) => (
            <li key={feature} className="py-2">
              {feature}
            </li>
          ))}
        </ul>
      </details>

      <NavLink
        to="/settings"
        className={({ isActive }) =>
          `mt-auto flex min-h-15 items-center gap-3 rounded-full px-3.5 text-sm font-medium transition-colors duration-150 hover:bg-hover ${
            isActive ? "bg-accent-soft text-accent" : "text-ink"
          }`
        }
      >
        <Avatar name={name} />
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <Settings className="size-4.5 text-muted" />
        <span className="sr-only">Settings</span>
      </NavLink>
    </nav>
  );
}
