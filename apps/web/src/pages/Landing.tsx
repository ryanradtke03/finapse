import { ArrowRight } from "lucide-react";
import { ClosingCta } from "../components/public/ClosingCta";
import { ComingSoon } from "../components/public/ComingSoon";
import { FeatureRows } from "../components/public/FeatureRows";
import { DEMO_PATH } from "../components/public/links";
import { PublicHero } from "../components/public/PublicHero";
import { PublicLayout } from "../components/public/PublicLayout";
import { SpendingPreview } from "../components/public/SpendingPreview";
import { StartLink } from "../components/public/StartLink";
import { Statement } from "../components/public/Statement";
import { ButtonLink } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { DEMO_MODE } from "../lib/config";

export default function Landing() {
  const { user } = useAuth();

  return (
    <PublicLayout
      hero={
        <PublicHero
          size="lg"
          headline={
            <>
              Know exactly where your{" "}
              <span className="text-accent">money goes</span>
            </>
          }
          description="Your spending, budgets, and accounts together in one clear place."
          actions={
            <>
              <StartLink size="lg" />
              {/* In demo mode the button above already leads there. */}
              {!user && !DEMO_MODE && (
                <ButtonLink to={DEMO_PATH} variant="ghost" size="lg">
                  Try the demo, no signup
                  <ArrowRight className="size-4" />
                </ButtonLink>
              )}
            </>
          }
        />
      }
    >
      <title>Finapse | Know exactly where your money goes</title>
      <SpendingPreview />
      <Statement />
      <FeatureRows />
      <ComingSoon />
      <ClosingCta />
    </PublicLayout>
  );
}
