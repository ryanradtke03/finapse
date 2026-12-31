# Design: crash-proof bank syncs

How to meet [spec.md](spec.md). The design is settled, apart from the choices marked "your choice". If something here turns out to be wrong, stop and tell Ryan instead of working around it.

Each sync is a row in Postgres. The API adds rows, and a separate worker process runs them.

## Settings

| Setting | Value | Why |
|---|---|---|
| Deadline (`locked_until`) | 30 seconds | Repeat syncs measured 0.65 to 1.07 s, and full refreshes 1.57 s and 2.5 s, all in Sandbox |
| Renewal | Every 10 seconds | One failed renewal still leaves another chance |
| Attempts | 5 | |
| Wait before a retry | `30 * 2 ** (attempts - 1)` seconds, then a random time between half of that and all of it | Spreads out jobs that failed together |
| Limit on each Plaid call | 10 seconds | `lib/plaidClient.ts` has none today. Set `timeout` in `baseOptions`. It also affects the API's own calls, so say so in the pull request |

`attempts` goes up when a worker claims the job, so it's already 1 when the first try fails.

## How a job moves

| From | To | When | Who |
|---|---|---|---|
| New | `WAITING` | A bank is connected or a webhook arrives | API |
| `WAITING` | `RUNNING` | `run_after` has come, and the bank has no running job | Any worker |
| `RUNNING` | `DONE` | The sync worked | The worker that holds it |
| `RUNNING` | `WAITING` | Temporary error, attempts left | The worker that holds it |
| `RUNNING` | `WAITING` | The sync worked but Plaid wasn't ready, attempts left, and no newer job is waiting | The worker that holds it |
| `RUNNING` | `FAILED` | Temporary error, but a newer job is already waiting for this bank | The worker that holds it |
| `RUNNING` | `FAILED` | Permanent error, or no attempts left | The worker that holds it |
| `RUNNING` | `RUNNING` | `locked_until` has passed, attempts left | Another worker |
| `RUNNING` | `FAILED` | `locked_until` has passed, no attempts left | Any worker's cleanup |

## The worker loop

1. Clean up jobs that ran out of attempts.
2. Claim one job.
3. Look up its bank, because `syncTransactions` needs the `userId` and the job only stores the bank.
4. Run the sync, renewing the deadline every 10 seconds.
5. Save the result, if this worker still holds the job.
6. If there was nothing to claim, sleep a few seconds.

A database error in any step must not end the process (G4.4). Log it safely, sleep, and go round again. If the result couldn't be saved, the job stays `RUNNING` and is taken over after its deadline.

## The worker inside the API

The Render demo has no separate worker. There, `RUN_WORKER_IN_API=true` makes the API run the same loop (`plaid.workerLoop.ts`). It has its own setting instead of following `DEMO_MODE`, because `npm run dev:demo` uses demo mode with a separate worker.

Sharing a process changes three things on the demo:

- **A crash stops both.** That includes the exit on an unhandled rejection, which Node would do anyway. Render restarts the API, and the job is taken over after its deadline.
- **The lock limits cover the API's queries too.** Postgres ends a transaction left idle for 30 seconds, and a query fails after waiting 30 seconds for a lock.
- **Shutdown waits for the current job.** If the host kills the process first, the job is taken over like any other crash.

## Queries

Claim a job (`$1` is the worker's ID):

```sql
UPDATE sync_jobs
SET status = 'RUNNING',
    attempts = attempts + 1,
    locked_by = $1,
    locked_until = now() + interval '30 seconds',
    updated_at = now()
WHERE id = (
  SELECT j.id
  FROM sync_jobs j
  WHERE (
      j.status = 'WAITING'
      AND j.run_after <= now()
      AND NOT EXISTS (
        SELECT 1
        FROM sync_jobs r
        WHERE r.plaid_item_id = j.plaid_item_id
          AND r.status = 'RUNNING'
      )
    )
    OR (
      j.status = 'RUNNING'
      AND j.locked_until < now()
      AND j.attempts < 5
    )
  ORDER BY j.run_after
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
RETURNING *;
```

Clean up jobs that ran out of attempts:

```sql
UPDATE sync_jobs
SET status = 'FAILED',
    last_error = 'Worker stopped responding',
    updated_at = now()
WHERE status = 'RUNNING' AND attempts >= 5 AND locked_until < now();
```

Renew, finish, retry later and give up all end with the same check, where `$1` is the job and `$2` is the worker:

```sql
WHERE id = $1 AND status = 'RUNNING' AND locked_by = $2;
```

- **Renew** sets `locked_until` to 30 seconds from now.
- **Finish** sets `DONE`.
- **Retry later** sets `WAITING`, a later `run_after` and `last_error`, and empties both lock columns.
- **Give up** sets `FAILED` and `last_error`.

If one of these changes 0 rows, this worker no longer holds the job and must not touch it again.

Always use `now()` in SQL for times, never the worker's own clock.

## Errors

| Error | How to spot it | Type |
|---|---|---|
| Plaid times out | Network error, no response | Temporary |
| Too many requests | Plaid returns 429 | Temporary |
| Plaid has an internal error | Plaid returns 500 or above | Temporary |
| Transactions changed during the download | `TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION` | Temporary |
| Database drops out during the save | Prisma error | Temporary |
| Anything else | Nothing in this table matches | Temporary |
| Bank isn't in the database | Finapse error, `status` 404 | Permanent |
| User must log in again | Finapse error, `status` 409 | Permanent |
| Bank is marked disconnected | Finapse error, `status` 400 | Permanent |
| Access token can't be decrypted | See below | Permanent |

**Tell Finapse errors from Plaid errors first.** Plaid's client throws Axios errors, which have `isAxiosError: true` and can carry a `status` of 400 too. Only an error that is not an Axios error may match a "Finapse error" row. For Plaid errors, use `getPlaidErrorCode` in `lib/errors.ts`, then the response status.

**Decryption, your choice.** A decryption failure is a plain `Error` with no `status`, so it looks like "anything else". Tell them apart without changing `syncTransactions`, for example by calling `decrypt` in the worker before the sync. `decrypt` also throws when `ENCRYPTION_KEY` is missing or the wrong length. That's a setup mistake, not a bad token, and it would fail every job for good. Check the key when the worker starts and refuse to run without a valid one. Explain your choice in the pull request.

**Plaid isn't ready yet (G5.6).** This isn't an error. Right after a bank is connected, Plaid can answer `NOT_READY` with no transactions and an empty cursor, and `syncTransactions` saves that cursor. So after a sync that worked, an empty `transaction_cursor` on the bank means Plaid wasn't ready. In Sandbox on December 30, the first call was empty and a call 5 seconds later returned 48 transactions. If attempts have run out or a newer job is waiting, the job ends as `DONE`.

**Older transactions arrive later (G5.7).** Plaid sends a new bank's recent transactions first and the rest afterwards. In Sandbox, a sync in between saved about a month, and the rest came 1 to 2 seconds later. `syncTransactions` doesn't return Plaid's status, so the worker can't see that more is coming. Instead, when a bank has no other `DONE` job, finishing its job also adds one that runs 5 minutes later. Both happen in one transaction, so a crash can't lose the second job. A bank linked before the queue existed gets one extra sync, which does no harm. If a webhook arrives while that second job waits, `enqueueSync` brings it forward to now, so the webhook isn't held up for 5 minutes. A job waiting to retry keeps its delay.

**What to save in `last_error`.** Save a short message, not the whole error. `toLoggableError` strips Plaid errors but returns every other error unchanged, and a Prisma error message can include query details.

## Traps

**These can destroy or expose real data:**

- **The worker will pick up the real `.env` by default.** `src/config/env.ts` imports `dotenv/config`, so any code that loads it from `apps/api` reads `apps/api/.env`. That file has `PLAID_ENV=production` and the real `finapse_dev` database. `prisma.config.ts` does the same, so a plain `npm run db:migrate` changes the real database. A variable missing from `.env.faults` is filled in from `.env` without a warning.
- **`npm run db:reset` deletes every local database,** including `finapse_dev`. It removes the whole Docker volume. Never run it for this work.
- **A raw Plaid error holds the Plaid secret and the access token.** Never save or log one. Pass it through `toLoggableError` first.

**These break the queue:**

- Prisma deletes a partial index added by hand in SQL at the next migration. The `raw(...)` form already in the schema is the one that stays, so don't reword it.
- `ON CONFLICT (plaid_item_id)` gives an error, because the unique index only covers waiting jobs. Add `WHERE status = 'WAITING'` to it, or use `ON CONFLICT DO NOTHING`.
- Raw SQL doesn't fill in `id` or `updated_at`, and it returns database column names such as `plaid_item_id`.
- "Retry later" can break the "one waiting job per bank" index if a webhook arrived during the sync. Catch that and give up on the job with a note that a newer one replaced it (G6.3).
- Stop the renewal timer even when the sync throws. Otherwise the worker keeps renewing a job it's finished with.
- Give every worker process its own ID. Two workers with the same ID break the ownership check.
- A worker that freezes inside the save keeps the bank's rows locked, and the worker that takes over waits for them. Limit both sides in Postgres (`db/lockLimits.ts`).

## Changed from the handoff

The queries, settings and build order are the same. These are new:

| Change | Why |
|---|---|
| Finapse errors must not be Axios errors | The status alone can't tell a Plaid 400 from "bank is disconnected" |
| The worker checks `ENCRYPTION_KEY` at startup | A missing key would otherwise mark every job as permanently failed |
| The worker must survive a database outage (G4.4) | The handoff only covered the database failing during a save |
| The "newer job replaced it" move is in the table | It was only in the list of traps |
| Clean shutdown has a pass test (G4.5) | It had none |
| The outage check is now two checks | It passed whether the job recovered or failed, so it couldn't catch a job that should have recovered |
| Repeat syncs keep the user's edits (G3.3) | The current save already does this, but no rule protected it |
| Warnings about `.env` loading and `db:reset` | Found by reading the code |
| The worker limits how long it can hold and wait for locks | Fault check E: a worker frozen inside the save blocked the other worker, and with it every bank |
