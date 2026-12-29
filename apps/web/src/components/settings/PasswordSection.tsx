import type { User } from "@finapse/types";
import googleLogo from "../../assets/google.svg";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { SettingsSection } from "./SettingsSection";

export function PasswordSection({ user }: { user: User }) {
  // Google accounts have no password to change (FIN-85).
  if (user.provider === "google") {
    return (
      <SettingsSection
        title="Password"
        description="You sign in with Google, so there's no password to change."
      >
        <p className="flex min-h-11 w-fit items-center gap-2.5 rounded-full bg-raised px-5 text-sm">
          <img src={googleLogo} alt="" className="size-4" />
          Signed in with Google
        </p>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection title="Password" description="Use at least 8 characters.">
      <ChangePasswordForm />
    </SettingsSection>
  );
}
