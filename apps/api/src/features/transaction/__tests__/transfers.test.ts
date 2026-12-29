import { describe, expect, it } from "vitest";
import { findTransferCategories, type TransferRow } from "../transfers";

const NOW = new Date("2026-12-29");

const CARD_PAYMENT = ["LOAN_PAYMENTS", "LOAN_PAYMENTS_CREDIT_CARD_PAYMENT"];
const VENMO = ["TRANSFER_OUT", "TRANSFER_OUT_ACCOUNT_TRANSFER"];
const ATM = ["TRANSFER_OUT", "TRANSFER_OUT_WITHDRAWAL"];
const TO_SAVINGS = ["TRANSFER_OUT", "TRANSFER_OUT_SAVINGS"];
const TRANSFER_IN = ["TRANSFER_IN", "TRANSFER_IN_ACCOUNT_TRANSFER"];
const SHOPPING = ["GENERAL_MERCHANDISE", "GENERAL_MERCHANDISE_ELECTRONICS"];

function row(
  id: string,
  account: "checking" | "savings" | "card",
  date: string,
  amount: number,
  [primary, detail]: (string | null)[],
): TransferRow {
  return {
    id,
    accountId: account,
    accountType: account === "card" ? "credit" : "depository",
    date: new Date(date),
    amount,
    personalFinanceCategory: primary,
    personalFinanceCategoryDetail: detail,
  };
}

const find = (...rows: TransferRow[]) =>
  Object.fromEntries(findTransferCategories(rows, NOW));

describe("card payments", () => {
  it("are spending when no card is connected", () => {
    expect(
      find(row("pay", "checking", "2026-12-28", 500, CARD_PAYMENT)),
    ).toEqual({ pay: "DEBT_AND_FEES" });
  });

  it("are transfers when they arrive on a connected card", () => {
    expect(
      find(
        row("pay", "checking", "2026-12-04", 500, CARD_PAYMENT),
        row("received", "card", "2026-12-07", -500, CARD_PAYMENT),
      ),
    ).toEqual({ pay: "TRANSFERS", received: "TRANSFERS" });
  });

  it("are told apart when only one of two cards is connected", () => {
    expect(
      find(
        row("pay", "checking", "2026-12-04", 500, CARD_PAYMENT),
        row("received", "card", "2026-12-04", -500, CARD_PAYMENT),
        row("other", "checking", "2026-12-05", 500, CARD_PAYMENT),
      ),
    ).toEqual({
      pay: "TRANSFERS",
      received: "TRANSFERS",
      other: "DEBT_AND_FEES",
    });
  });

  it("wait a few days for the card's side to post", () => {
    const purchase = row("tv", "card", "2026-12-01", 80, SHOPPING);
    const recent = row("pay", "checking", "2026-12-27", 500, CARD_PAYMENT);
    const old = row("pay", "checking", "2026-12-10", 500, CARD_PAYMENT);
    expect(find(purchase, recent)).toEqual({});
    expect(find(purchase, old)).toEqual({ pay: "DEBT_AND_FEES" });
  });

  it("are recognized on the card however Plaid labels them", () => {
    expect(
      find(
        row("pay", "checking", "2026-12-04", 500, CARD_PAYMENT),
        row("received", "card", "2026-12-04", -500, [null, null]),
        row("extra", "card", "2026-12-09", -75, [
          "LOAN_PAYMENTS",
          "LOAN_PAYMENTS_OTHER_PAYMENT",
        ]),
      ),
    ).toEqual({ pay: "TRANSFERS", received: "TRANSFERS", extra: "TRANSFERS" });
  });

  it("don't match money arriving anywhere but on a card", () => {
    expect(
      find(
        row("pay", "checking", "2026-12-04", 500, CARD_PAYMENT),
        row("in", "savings", "2026-12-04", -500, TRANSFER_IN),
      ),
    ).toEqual({ pay: "DEBT_AND_FEES" });
  });
});

describe("payments to people and cash", () => {
  it("are spending", () => {
    expect(
      find(
        row("venmo", "checking", "2026-12-04", 25, VENMO),
        row("atm", "checking", "2026-12-05", 60, ATM),
      ),
    ).toEqual({ venmo: "OTHER", atm: "OTHER" });
  });

  it("are transfers when the money lands in another connected account", () => {
    expect(
      find(
        row("out", "checking", "2026-12-04", 400, VENMO),
        row("in", "savings", "2026-12-05", -400, TRANSFER_IN),
      ),
    ).toEqual({ out: "TRANSFERS", in: "TRANSFERS" });
  });

  it("don't match the same account, a late arrival or a refund", () => {
    expect(
      find(
        row("venmo", "checking", "2026-12-04", 400, VENMO),
        row("same", "checking", "2026-12-04", -400, TRANSFER_IN),
        row("late", "savings", "2026-12-12", -400, TRANSFER_IN),
        row("refund", "card", "2026-12-04", -400, SHOPPING),
      ),
    ).toEqual({ venmo: "OTHER" });
  });

  it("don't take the match of a transfer Plaid is sure about", () => {
    expect(
      find(
        row("venmo", "checking", "2026-12-04", 400, VENMO),
        row("save", "checking", "2026-12-04", 400, TO_SAVINGS),
        row("in", "savings", "2026-12-04", -400, TRANSFER_IN),
      ),
    ).toEqual({ venmo: "OTHER", save: "TRANSFERS", in: "TRANSFERS" });
  });
});

it("leaves savings and ordinary spending to Plaid's category", () => {
  expect(
    find(
      row("save", "checking", "2026-12-04", 400, TO_SAVINGS),
      row("tv", "card", "2026-12-04", 80, SHOPPING),
    ),
  ).toEqual({});
});
