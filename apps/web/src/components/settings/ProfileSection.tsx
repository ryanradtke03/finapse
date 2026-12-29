import type { User } from "@finapse/types";
import { useState } from "react";
import { updateProfile } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { useZodForm } from "../../hooks/useZodForm";
import { profileSchema } from "../../schemas/auth";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { FormMessage } from "../ui/FormMessage";
import { SettingsSection } from "./SettingsSection";

export function ProfileSection({ user }: { user: User }) {
  const { refresh } = useAuth();
  const [saved, setSaved] = useState(false);

  const { values, field, formError, pending, handleSubmit } = useZodForm({
    schema: profileSchema,
    initialValues: { fullName: user.fullName },
    onSubmit: async ({ fullName }) => {
      await updateProfile(fullName);
      await refresh(); // Updates the name in the sidebar and avatar.
      setSaved(true);
    },
  });
  const unchanged = values.fullName.trim() === user.fullName;

  return (
    <SettingsSection
      title="Profile"
      description="This name appears in the app."
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex w-full flex-col gap-5 md:items-start"
      >
        <TextField
          label="Name"
          autoComplete="name"
          maxLength={100}
          className="w-full"
          {...field("fullName")}
        />
        <TextField
          label="Email"
          type="email"
          value={user.email}
          readOnly
          hint="Your email can't be changed."
          className="w-full"
        />
        <FormMessage message={formError} />
        {saved && unchanged && (
          <FormMessage tone="success" message="Profile updated." />
        )}
        <Button type="submit" disabled={pending || unchanged}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </form>
    </SettingsSection>
  );
}
