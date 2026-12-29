import { ClosingCta } from "../components/public/ClosingCta";
import { ComingSoon } from "../components/public/ComingSoon";
import { FeatureRows } from "../components/public/FeatureRows";
import { PublicHero } from "../components/public/PublicHero";
import { PublicLayout } from "../components/public/PublicLayout";

export default function Features() {
  return (
    <PublicLayout
      hero={
        <PublicHero
          headline="Everything you need, nothing you don't"
          description="Built for people who want clarity over complexity."
        />
      }
    >
      <title>Features | Finapse</title>
      <FeatureRows />
      <ComingSoon />
      <ClosingCta />
    </PublicLayout>
  );
}
