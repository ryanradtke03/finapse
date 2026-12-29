import { Plus } from "lucide-react";
import { useConnectBank } from "../../hooks/useConnectBank";
import { Button } from "../ui/Button";
import { Panel } from "../ui/Panel";

interface ConnectBankPanelProps {
  title: string;
}

/** Closes the bank list, and stands in for it when no bank is linked. */
export function ConnectBankPanel({ title }: ConnectBankPanelProps) {
  const { connect, pending, error } = useConnectBank();

  return (
    <Panel>
      <div className="flex flex-col items-center gap-3.5 py-3 text-center md:py-5">
        <h2 className="font-heading text-2xl md:text-3xl">{title}</h2>
        <p className="max-w-110 text-[15px] leading-relaxed text-muted">
          You sign in with your bank through Plaid. Finapse never sees your
          password.
        </p>
        <Button
          variant="secondary"
          className="mt-2"
          disabled={pending}
          onClick={connect}
        >
          <Plus className="size-4" />
          {pending ? "Connecting…" : "Connect a bank"}
        </Button>
        {error && (
          <p
            role="alert"
            className="max-w-110 text-sm leading-relaxed text-danger"
          >
            {error}
          </p>
        )}
      </div>
    </Panel>
  );
}
