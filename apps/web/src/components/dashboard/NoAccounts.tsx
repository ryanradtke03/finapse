import { PageBody, PageHero } from "../layout/PageHero";
import { ButtonLink } from "../ui/Button";
import { EmptyState } from "../ui/PageState";
import { Panel } from "../ui/Panel";

/** The dashboard before any bank is linked. */
export function NoAccounts() {
  return (
    <>
      <PageHero
        title="Dashboard"
        description="Your balance and spending will show up here."
      />
      <PageBody>
        <Panel>
          <EmptyState
            title="No accounts yet"
            description="Connect a bank and your balances and transactions come in on their own."
            action={<ButtonLink to="/accounts">Go to accounts</ButtonLink>}
          />
        </Panel>
      </PageBody>
    </>
  );
}
