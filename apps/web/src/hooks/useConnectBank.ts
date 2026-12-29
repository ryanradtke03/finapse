import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { usePlaidLink, type PlaidLinkOnSuccess } from "react-plaid-link";
import { createLinkToken, exchangeToken, syncTransactions } from "../api/plaid";
import { getBankErrorMessage } from "../lib/accounts";
import logger from "../utils/logger";
import { invalidateBankQueries } from "./useBankActions";

interface LinkSession {
  token: string;
  /** Set when updating a bank that is already linked. */
  itemId?: string;
}

/**
 * Opens Plaid Link. Pass the id of a linked bank to reconnect it or add accounts
 * to it; leave it out to connect a new bank.
 */
export function useConnectBank(itemId?: string) {
  const queryClient = useQueryClient();
  const [requesting, setRequesting] = useState(false);
  const [session, setSession] = useState<LinkSession | null>(null);
  const [error, setError] = useState("");

  const onSuccess: PlaidLinkOnSuccess = async (publicToken, metadata) => {
    try {
      if (session?.itemId) {
        // The bank keeps its access token, so there is nothing to exchange.
        await syncTransactions(session.itemId);
      } else {
        await exchangeToken(publicToken, {
          id: metadata.institution!.institution_id,
          name: metadata.institution!.name,
          accounts: metadata.accounts,
        });
      }
    } catch (err) {
      logger.error("Saving the bank connection failed", { err: String(err) });
      setError(
        getBankErrorMessage(
          err,
          "We couldn't finish connecting your bank. Please try again.",
        ),
      );
    } finally {
      setSession(null);
      // Also after a failure, which can mean a bank now needs reconnecting.
      await invalidateBankQueries(queryClient);
    }
  };

  const {
    open,
    ready,
    error: scriptError,
  } = usePlaidLink({
    token: session?.token ?? "",
    onSuccess,
    onExit: (err) => {
      if (err) logger.error("Plaid Link closed", { err: err.error_code });
      setSession(null);
    },
  });

  useEffect(() => {
    if (session && ready) open();
  }, [session, ready, open]);

  const connect = async () => {
    setRequesting(true);
    setError("");
    try {
      const { link_token, mode, item_id } = await createLinkToken(itemId);
      setSession({
        token: link_token,
        itemId: mode === "update" ? item_id : undefined,
      });
    } catch (err) {
      logger.error("Creating a Plaid Link token failed", { err: String(err) });
      setError(
        getBankErrorMessage(
          err,
          "We couldn't reach Plaid, which links your bank. Please try again in a few minutes.",
        ),
      );
    } finally {
      setRequesting(false);
    }
  };

  // Usually an ad blocker stopping Plaid's script.
  const blocked = session !== null && scriptError !== null;

  return {
    connect,
    pending: requesting || (session !== null && !blocked),
    error: blocked
      ? "Plaid didn't load. Turn off any ad blocker for this page, reload it and try again."
      : error,
  };
}
