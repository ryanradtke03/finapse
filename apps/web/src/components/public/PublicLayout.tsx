import type { ReactNode } from "react";
import { PublicFooter } from "./PublicFooter";

interface PublicLayoutProps {
  hero: ReactNode;
  children: ReactNode;
}

/** Hero, evenly spaced sections and footer: the frame of every public page. */
export function PublicLayout({ hero, children }: PublicLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1">
        {hero}
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-20 px-3 pt-16 pb-20 md:gap-28 md:px-12 md:pt-24 md:pb-28 lg:gap-38 lg:pt-32 lg:pb-38">
          {children}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
