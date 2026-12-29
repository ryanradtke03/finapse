import type { Account } from "@finapse/types";

function isType(account: Account, type: "credit" | "loan"): boolean {
  return account.type.toLowerCase() === type;
}

function isDebt(account: Account): boolean {
  return isType(account, "credit") || isType(account, "loan");
}

/** What is left after debts. Card and loan balances are money owed. */
export function getTotalBalance(accounts: Account[]): number {
  return accounts.reduce((total, account) => {
    const balance = Number(account.balanceCurrent ?? 0);
    return total + (isDebt(account) ? -balance : balance);
  }, 0);
}

/** "card", "cards", "card and loans". Empty when nothing is owed. */
function describeDebts(accounts: Account[]): string {
  const owed = accounts.filter((a) => Number(a.balanceCurrent ?? 0) !== 0);
  return (["credit", "loan"] as const)
    .map((type) => {
      const count = owed.filter((account) => isType(account, type)).length;
      const noun = type === "credit" ? "card" : "loan";
      return count > 1 ? `${noun}s` : count === 1 ? noun : "";
    })
    .filter(Boolean)
    .join(" and ");
}

/** The sentence under the total balance. */
export function describeBalance(
  accounts: Account[],
  labels: Map<string, string>,
): string {
  if (accounts.length === 0) return "No linked account matches this filter.";
  if (accounts.length === 1) {
    const [account] = accounts;
    const label = labels.get(account.id) ?? account.name;
    return isDebt(account) ? `What you owe on ${label}.` : `In ${label}.`;
  }
  const debts = describeDebts(accounts);
  return debts
    ? `Across ${accounts.length} accounts, after what you owe on your ${debts}.`
    : `Across ${accounts.length} accounts.`;
}
