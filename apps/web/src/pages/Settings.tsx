import { useState } from "react";
import { PageBody, PageHero } from "../components/layout/PageHero";
import { DeleteAccountDialog } from "../components/settings/DeleteAccountDialog";
import { PasswordSection } from "../components/settings/PasswordSection";
import { ProfileSection } from "../components/settings/ProfileSection";
import { SettingsSection } from "../components/settings/SettingsSection";
import { Button } from "../components/ui/Button";
import { Panel } from "../components/ui/Panel";
import { useAuth } from "../context/AuthContext";
import { DEMO_MODE } from "../lib/config";

export default function Settings() {
  const { user, logout } = useAuth();
  const [deleting, setDeleting] = useState(false);

  if (!user) return null;

  return (
    <>
      <title>Settings | Finapse</title>
      <PageHero title="Settings" description={`Signed in as ${user.email}`} />
      <PageBody>
        {DEMO_MODE ? (
          <Panel title="Shared demo account">
            <p className="text-[15px] leading-relaxed text-muted">
              Everyone who tries the demo uses this account, so its name and
              password can't be changed and it can't be deleted.
            </p>
          </Panel>
        ) : (
          <>
            <ProfileSection user={user} />
            <PasswordSection user={user} />
          </>
        )}

        <SettingsSection
          title="Log out"
          description="You're signed in on this device."
        >
          <Button variant="secondary" onClick={logout}>
            Log out
          </Button>
        </SettingsSection>

        {!DEMO_MODE && (
          <SettingsSection
            title="Delete account"
            description="This removes your banks, transactions, and budgets. It can't be undone."
          >
            <Button variant="danger" onClick={() => setDeleting(true)}>
              Delete account
            </Button>
          </SettingsSection>
        )}
      </PageBody>

      {deleting && (
        <DeleteAccountDialog
          email={user.email}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
