import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { COMING_SOON } from "../components/layout/navigation";
import { PageBody, PageHero } from "../components/layout/PageHero";
import { Panel } from "../components/ui/Panel";
import { useAuth } from "../context/AuthContext";

const LINKS = [
  { to: "/settings", label: "Settings" },
  { to: "/contact", label: "Help and contact" },
];

const ROW =
  "flex min-h-16 w-full items-center justify-between text-left text-[17px] font-medium transition-colors duration-150 hover:text-accent";

export default function More() {
  const { logout } = useAuth();

  return (
    <>
      <title>More | Finapse</title>
      <PageHero title="More" />
      <PageBody>
        <Panel className="py-1.5! md:py-3!">
          <ul className="divide-y divide-line-soft">
            {LINKS.map(({ to, label }) => (
              <li key={to}>
                <Link to={to} className={ROW}>
                  {label}
                  <ChevronRight className="size-4 text-muted" />
                </Link>
              </li>
            ))}
            <li>
              <button type="button" onClick={logout} className={ROW}>
                Log out
                <ChevronRight className="size-4 text-muted" />
              </button>
            </li>
          </ul>
        </Panel>

        <Panel title="Coming soon">
          <ul className="flex flex-wrap gap-2">
            {COMING_SOON.map((feature) => (
              <li
                key={feature}
                className="flex min-h-10 items-center rounded-full bg-raised px-4 text-sm text-soft"
              >
                {feature}
              </li>
            ))}
          </ul>
        </Panel>
      </PageBody>
    </>
  );
}
