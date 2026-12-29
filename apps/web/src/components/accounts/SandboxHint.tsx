import { SANDBOX_CREDENTIALS } from "../../lib/config";
import { Panel } from "../ui/Panel";

/** Tells visitors of the public demo how to connect a pretend bank. */
export function SandboxHint() {
  return (
    <Panel title="This is a demo">
      <p className="max-w-2xl text-[15px] leading-relaxed text-soft">
        No real bank data is used. To try connecting a bank, pick any one and
        sign in with the username{" "}
        <strong className="font-medium text-ink">
          {SANDBOX_CREDENTIALS.username}
        </strong>{" "}
        and the password{" "}
        <strong className="font-medium text-ink">
          {SANDBOX_CREDENTIALS.password}
        </strong>
        . If it asks for a code, use{" "}
        <strong className="font-medium text-ink">1234</strong>.
      </p>
    </Panel>
  );
}
