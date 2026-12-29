import { FeatureRow } from "./FeatureRow";
import { SampleAccounts } from "./SampleAccounts";
import { SampleBudgets } from "./SampleBudgets";
import { SampleTransactions } from "./SampleTransactions";

export function FeatureRows() {
  return (
    <>
      <FeatureRow
        title="See it all at a glance"
        description="Income, spending, and balances from every account, in one clean view."
      >
        <SampleAccounts />
      </FeatureRow>
      <FeatureRow
        title="Budgets that warn you early"
        description="Set limits by category and hear about it before you go over, not after."
      >
        <SampleBudgets />
      </FeatureRow>
      <FeatureRow
        title="Every transaction, one list"
        description="Search by merchant and filter by category, account, or date."
      >
        <SampleTransactions />
      </FeatureRow>
    </>
  );
}
