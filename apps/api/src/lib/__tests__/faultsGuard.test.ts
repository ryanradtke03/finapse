import { describe, expect, it } from "vitest";
import { assertFaultsEnvironment } from "../faultsGuard";

const env = (plaidEnv?: string, databaseUrl?: string) => ({
  PLAID_ENV: plaidEnv,
  DATABASE_URL: databaseUrl,
});
const url = (database: string) =>
  `postgresql://finapse:hunter2@localhost:5432/${database}?schema=public`;

describe("assertFaultsEnvironment", () => {
  it("allows Sandbox with the faults database", () => {
    expect(() =>
      assertFaultsEnvironment(env("sandbox", url("finapse_faults"))),
    ).not.toThrow();
  });

  it.each([["production"], [""], [undefined]])(
    "refuses PLAID_ENV=%s",
    (plaidEnv) => {
      expect(() =>
        assertFaultsEnvironment(env(plaidEnv, url("finapse_faults"))),
      ).toThrow("PLAID_ENV");
    },
  );

  it.each([
    [url("finapse_dev")],
    [url("finapse_demo")],
    [url("finapse_faults_old")],
    [url("finapse_dev") + "&note=/finapse_faults"],
    [url("")],
    ["not a url"],
    [undefined],
  ])("refuses DATABASE_URL=%s", (databaseUrl) => {
    expect(() =>
      assertFaultsEnvironment(env("sandbox", databaseUrl)),
    ).toThrow("DATABASE_URL");
  });

  it("keeps the database password out of the error", () => {
    expect(() =>
      assertFaultsEnvironment(env("sandbox", url("finapse_dev"))),
    ).toThrow(/^(?!.*hunter2)/);
  });
});
