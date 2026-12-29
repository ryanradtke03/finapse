import { NavLink, useLocation } from "react-router-dom";
import { MORE_ITEM, NAV_ITEMS } from "./navigation";

/** Floating navigation for phones and tablets. */
export function TabBar() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-lg rounded-[33px] border border-line bg-raised p-1 lg:hidden"
    >
      {[...NAV_ITEMS, MORE_ITEM].map(({ to, label, tabLabel, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => {
            // Settings is reached through More, so More stays lit there.
            const active =
              isActive || (to === MORE_ITEM.to && pathname === "/settings");
            return `flex min-h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[27px] text-[11px] transition-colors duration-150 ${
              active
                ? "bg-accent-soft font-semibold text-accent"
                : "text-soft hover:text-ink"
            }`;
          }}
        >
          <Icon className="size-[18px]" />
          {tabLabel ?? label}
        </NavLink>
      ))}
    </nav>
  );
}
