# Testing

## Unit tests (apps/api)

Vitest, wired up via `apps/api/package.json`'s `test` script (also reachable from the repo
root as `npm run test`). Test files live next to the code they cover, under `__tests__/`:

- `src/features/transaction/__tests__/recurring-detection.test.ts` — covers
  `computeRecurringIds`, the pure function behind the subscription-detection heuristic
  (`getInsights` is a thin Prisma-fetching wrapper around it). Exercises the
  same scenarios as `sandbox-test-data.json` below: true-positive chains, the category
  eligibility gate, the 3-occurrence minimum, a mid-chain amount-tolerance break, and
  cross-account isolation.
- `src/lib/__tests__/categories.test.ts` — covers the mapping from Plaid's categories to
  Finapse's, the matching query filter, and validation of categories sent by a client.
- `src/features/transaction/__tests__/transaction.service.test.ts` — covers merchant rule
  matching and `summarize`, which leaves transfers out of the totals and takes refunds off
  spending.
- `src/features/transaction/__tests__/transfers.test.ts` — covers `findTransferCategories`,
  which decides whether a card payment, a payment to a person or a cash withdrawal is
  spending or a transfer between connected accounts.
- `src/features/transaction/__tests__/trends.test.ts` — covers `getTrendMonths` and
  `findTrends`, which compare a month with the user's usual spending.
- `src/features/plaid/__tests__/plaid.webhook.test.ts` — covers `routeWebhook`, the pure
  function that maps a Plaid `webhook_type` + `webhook_code` (+ error code) to an action
  (`sync` / `reauth` / `ignore`), kept I/O-free so the routing logic is tested without
  hitting Plaid or the DB.
- `src/features/plaid/__tests__/plaid.service.test.ts` — covers relinking a bank and expired
  logins, with Prisma and the Plaid client mocked.
- `src/features/plaid/__tests__/plaid.worker.test.ts` — covers `runNextJob`: when a job
  finishes, tries again or gives up, and renewing it during the sync. The job queries are mocked.
- `src/features/plaid/__tests__/plaid.workerLoop.test.ts` — covers `runWorker`: finishing the
  current job before it stops, and carrying on after an error.
- `src/features/plaid/__tests__/plaid.syncErrors.test.ts` — covers `describeSyncError`, which
  sorts a failed sync into temporary or permanent and gives a reason that is safe to save.
- `src/lib/__tests__/errors.test.ts` — sends a real Plaid SDK request to a local server that
  fails it, and checks that the logged error holds neither the secret nor the access token.

Run with:

```bash
cd apps/api && npm run test        # single run
cd apps/api && npm run test:watch  # watch mode
```

These functions were deliberately kept pure (plain objects/arrays in, no Prisma calls) and
exported specifically so they're testable without a live database — `vitest.config.ts` sets
a dummy `DATABASE_URL` only so importing `transaction.service.ts` doesn't throw at
`src/db/prisma.ts`'s module-load-time env check; no real connection is ever made.

## Database tests (apps/api)

Files ending in `.db.test.ts` run against a real Postgres, because what they check happens in
the database. `npm run test` skips them.

- `src/features/plaid/__tests__/plaid.jobs.db.test.ts` — covers the job queue's queries:
  claiming a job, one running job per bank, and a worker that lost its job changing nothing.
- `src/features/plaid/__tests__/plaid.sync.db.test.ts` — covers connecting a bank and webhooks
  saving a job, and a repeated sync keeping the user's edits. Plaid is mocked.

Run them from the repo root with `npm run test:db`. This needs `apps/api/.env.faults` (copy
`.env.faults.example`) and a migrated `finapse_faults` database. They empty the queue, so they
refuse to run on any other database, and no worker should be running on that one at the time. CI
runs them with its own Postgres.

## Unit tests (apps/web)

Vitest covers pure helpers in `src/lib/`, such as `getTrend`, which decides the direction and
color of a comparison. Run with `cd apps/web && npm run test`.

## Plaid Sandbox custom test user

Plaid's default Sandbox test user (`user_good` / `pass_good`) gives every developer the
same small, repetitive canned dataset. That's fine for a quick smoke test, but it's bad
for testing anything data-dependent — e.g. the recurring/subscription-detection heuristic
in `apps/api/src/features/transaction/transaction.service.ts` (`getInsights`),
where the default data's repetitiveness produces coincidental false positives that have
nothing to do with real subscription behavior.

Instead, use a **custom Sandbox user** with a deliberately-designed dataset.

### The config

Lives at [`apps/api/sandbox-test-data.json`](../apps/api/sandbox-test-data.json). Safe to
commit — it's fake Sandbox-only data, no real credentials or secrets. Covers:

- A clean recurring subscription (Netflix, 4 months, exact amount) — should flag as Subscription.
- A second recurring subscription in a different eligible category (Comcast, Rent & Utilities).
- A subscription whose price changes partway through (Spotify) — exercises the amount-tolerance
  edge case; may or may not flag depending on how the run-detection handles the break.
- A same-cadence, same-amount, *ineligible-category* lookalike (Starbucks, Food & Drink) —
  must NOT flag, tests the category gate.
- Recurring payroll (Income) — same shape as a subscription, must NOT flag either.
- A right-category pair with only 2 occurrences (Planet Fitness) — must NOT flag, tests
  the "need 3, not 2" rule.
- A handful of one-off purchases across categories, for Dashboard/Budgets variety.
- One transaction posted in the future, to produce a pending transaction.

### Username

Saved in the Plaid Dashboard (Developers → Sandbox → Sandbox Users →
[dashboard.plaid.com/developers/sandbox?tab=testUsers](https://dashboard.plaid.com/developers/sandbox?tab=testUsers))
as:

- **Name** (dashboard label only): `Finapse — Recurring Test Data`
- **Username**: `custom_recurring_test` (Plaid prefixes custom Sandbox usernames with
  `custom_` automatically — the Dashboard field only takes the part after that)
- **JSON config**: contents of `sandbox-test-data.json`, pasted in as-is

This makes it reusable — link against `custom_recurring_test` + any non-empty password any
time you need this dataset again, without re-pasting JSON.

For a one-off test without touching the Dashboard: in Plaid Link, use username `user_custom`
and paste the entire JSON config as the password field instead.

Either way, pick any non-OAuth Sandbox institution in Link (First Platypus Bank is the one
Plaid's own docs use as the default example).

### Adding more scenarios

Edit `sandbox-test-data.json` directly — `transactions[]` entries just need
`date_transacted` / `date_posted` / `amount` / `description` / `currency`. Plaid infers
`merchant_name` and `personal_finance_category` from the `description` text using its own
categorization model, so use realistic merchant-style strings ("NETFLIX.COM", not
"Netflix subscription"). There's no field to force a category directly.
