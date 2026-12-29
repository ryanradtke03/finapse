import { Link } from "react-router-dom";
import { LegalPage } from "../components/public/LegalPage";
import { LegalSection } from "../components/public/LegalSection";

export default function Terms() {
  return (
    <LegalPage title="Terms of service">
      <title>Terms of service | Finapse</title>
      <LegalSection heading="Using Finapse">
        By creating an account you agree to use Finapse lawfully and to keep
        your login credentials secure. You're responsible for activity that
        happens under your account.
      </LegalSection>

      <LegalSection heading="Your data and accounts">
        Finapse connects to your financial institutions through a third-party
        banking provider to read transaction and balance data. You can revoke
        this access at any time by disconnecting a bank.
      </LegalSection>

      <LegalSection heading="No financial advice">
        Finapse provides tools to organize and visualize your money. It does not
        provide financial, tax, or investment advice. Decisions you make based
        on the app are your own.
      </LegalSection>

      <LegalSection heading="Availability">
        We work to keep Finapse running smoothly but don't guarantee
        uninterrupted access. Features may change as the product evolves.
      </LegalSection>

      <LegalSection heading="Contact">
        Questions about these terms? Reach us through the{" "}
        <Link
          to="/contact"
          className="text-accent underline underline-offset-4 hover:text-accent-hover"
        >
          Contact page
        </Link>
        .
      </LegalSection>
    </LegalPage>
  );
}
