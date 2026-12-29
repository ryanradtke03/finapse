import { Link } from "react-router-dom";
import { FOOTER_LINKS, REPO_URL } from "./links";

const linkStyles =
  "flex min-h-11 items-center transition-colors duration-150 hover:text-ink";

export function PublicFooter() {
  return (
    <footer className="mx-auto w-full max-w-[1200px] px-5 pb-8 md:px-12 md:pb-10">
      {/* Sized by its container, so the wordmark spans the page at any width. */}
      <div aria-hidden="true" className="@container">
        <div className="text-center text-[26cqw] leading-[1.15] font-semibold tracking-[-0.06em] whitespace-nowrap">
          Finapse
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-1 pt-4 text-sm text-muted md:flex-row md:pt-6">
        <nav
          aria-label="Footer"
          className="flex flex-wrap justify-center gap-x-4 sm:gap-x-7"
        >
          {FOOTER_LINKS.map(({ to, label }) => (
            <Link key={to} to={to} className={linkStyles}>
              {label}
            </Link>
          ))}
          <a href={REPO_URL} className={linkStyles}>
            GitHub
          </a>
        </nav>
        <span className="flex min-h-11 items-center">
          © {new Date().getFullYear()} Finapse
        </span>
      </div>
    </footer>
  );
}
