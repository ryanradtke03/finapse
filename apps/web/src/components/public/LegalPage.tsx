import type { ReactNode } from "react";
import { PublicHero } from "./PublicHero";
import { PublicLayout } from "./PublicLayout";

interface LegalPageProps {
  title: string;
  children: ReactNode;
}

export function LegalPage({ title, children }: LegalPageProps) {
  return (
    <PublicLayout
      hero={
        <PublicHero
          headline={title}
          description="Last updated August 2026. Placeholder text, to be replaced with reviewed legal copy before launch."
        />
      }
    >
      <div className="mx-auto flex max-w-[760px] flex-col gap-10 px-3 md:gap-14 md:px-0">
        {children}
      </div>
    </PublicLayout>
  );
}
