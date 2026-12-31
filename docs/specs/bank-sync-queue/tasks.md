# Tasks: crash-proof bank syncs

Read [spec.md](spec.md) and [design.md](design.md) first. Do the tasks in order. Commit after each one, and keep each commit to one task. IDs such as G1.2 are examples in the spec.

## Rules for the whole job

- Never use real bank data. Use only the `finapse_faults` environment from task 0.
- Don't merge to main until task 8 is done and `RUN_WORKER_IN_API` is `true` on Render. The demo deploys from main and has no separate worker, so queued syncs would never run without it.
- Call `syncTransactions`, but don't change it. If you think it has to change, stop and ask Ryan.
- Report only what you measured. If a check failed, didn't run or surprised you, say so. Never fill in a number.
- If a rule in the spec is wrong or can't be met, stop and tell Ryan.

## Where the code stands

Ryan's branch is `bank-sync-queue`. It was not on GitHub when this was written, only on Ryan's Mac.

| Part | State on December 30, 2026 |
|---|---|
| `SyncJob` model and migration `20261230044421_add_sync_jobs` | Committed |
| `enqueueSync(plaidItemId)` in `features/plaid/plaid.jobs.ts` | Committed |
| Webhook saves a job before it answers, in `plaid.controller.ts` | Committed |
| Everything else | Not started |

`apps/api/package.json` also has an uncommitted `@vitest/coverage-v8` line that isn't part of this work. Leave it out of the commits.

## 0. Set up

- [x] **Ryan:** commit the webhook change and push the branch.

```
git add apps/api/src/features/plaid/plaid.controller.ts
git commit -m "Save a job when a webhook arrives"
git push -u origin bank-sync-queue
```

- [x] Copy `spec.md`, `design.md` and `tasks.md` to `docs/specs/bank-sync-queue/` on that branch.
- [x] Copy `apps/api/.env.demo` to `apps/api/.env.faults`. Keep `PLAID_ENV=sandbox`, and point `DATABASE_URL` at a new database called `finapse_faults`. Check that every variable the API uses is set there, because a missing one comes from the real `.env`. Git already ignores this file.
- [x] Run every command for this work through that file, for example `dotenv -e .env.faults -- prisma migrate deploy` from `apps/api`. Then run `npm run prisma:generate`, because a migration doesn't do that in Prisma 7.
- [x] Add a guard that stops the program unless `PLAID_ENV` is `sandbox` and the database is named `finapse_faults`. Every fault check script, every real-database test and the script that starts the worker for checks must use it. In CI, the test database must have that name too.
- [x] Read the `SyncJob` model and find out what happens to a job when its bank is removed, including mid-sync. Write the answer in the pull request.

If Prisma asks to reset any database other than `finapse_faults`, stop and ask Ryan.

## 1. Save a new bank and its first job together

- [x] In `exchangePublicToken` (`plaid.service.ts`), make both Plaid calls first. Then save the bank, its accounts and one `syncJob` in a single `prisma.$transaction`.
- [x] Remove the background `syncTransactions` call from `exchangePublicTokenHandler`.
- [x] Update the existing tests, which mock Prisma.

Done when G1.1, G1.2, G1.3 and G6.1 pass. For webhook tests, mock `verifyPlaidWebhook` in the test. Don't weaken the signature check in the code.

## 2. A worker for syncs that go well

- [x] Add `apps/api/src/worker.ts` with the loop from the design.
- [x] Add npm scripts to run it in development, run the compiled file, and run the compiled file with `.env.faults`.

Done when G1.4 and G1.5 pass, and a new Sandbox bank syncs without anyone pressing anything.

## 3. Retries and recovery

- [x] Write one function that sorts an error into temporary or permanent, and one that works out the wait. Neither touches the database.
- [x] Connect them to the worker, and add the 10-second Plaid limit.
- [x] Handle the "newer job replaced it" case.
- [x] Try again when Plaid isn't ready (G5.6). Task 2's check with a new Sandbox bank needs this, so build it there.
- [x] Sync a new bank once more after its first job (G5.7).

Done when G4.2, G4.4, G5.2, G5.3, G5.4, G5.5, G5.6, G5.7, G6.2 and G6.3 pass.

## 4. Clean shutdown

- [x] On SIGTERM or SIGINT, stop claiming, finish the current job while still renewing it, then exit.

Done when G4.5 passes.

## 5. Tests and a way to see jobs

- [x] Unit tests for both functions from task 3, with a case for every row of the error table.
- [x] Tests against a real Postgres for the claim query and the ownership check (G2.2, G2.3) and for repeat syncs keeping the user's edits (G3.3). Put them behind their own command, so `npm run test` still works without a database. Run them in CI with a Postgres service, unless Ryan answered question 2 in the spec differently.
- [x] Break the claim query on purpose by removing `NOT EXISTS`, and confirm that a test fails. Do the same with `locked_by` in the ownership check. Then put both back.
- [x] One command that shows the queue (G7.1).

## 6. Fault checks

Write down what you expect before each run. Run the compiled worker, and kill the Node process itself, not the npm or watch wrapper around it. Use `kill -9`, because a clean shutdown proves nothing.

| Check | Setup | Record | Passes when |
|---|---|---|---|
| **A. Kill points** (G3.1, G4.1) | Kill the worker right after the claim, during the Plaid download, inside the save, and after the save but before `DONE`. Five runs each. Another worker finishes the job | Recovery time, attempts, final state, and the transactions compared with a normal sync | All 20 runs end `DONE` with matching transactions |
| **B. Contention** (G2.1) | Two workers and 200 jobs, with a stub in place of the sync | How many times each job ran, and jobs per second with one worker and with two | Every job ran exactly once |
| **C1. Short outage** (G5.1) | Every Plaid call fails for 2 minutes, then works | The time of each attempt, each `run_after`, and the final state | The job ends `DONE` |
| **C2. Long outage** (G5.2) | Every Plaid call keeps failing | The same | The job ends `FAILED` after 5 attempts |
| **D. Bad job** (G4.3) | One job that always fails, queued ahead of 20 good ones | When the good jobs finish, and what the failed job says | The good jobs finish without waiting for the bad one's retries |
| **E. Pause** (G2.2, G3.2) | `kill -STOP` a worker during a sync for longer than 30 seconds, let a second worker finish the job, then `kill -CONT` | What the first worker managed to write | It changes 0 job rows, there are no duplicate transactions, and the rows match a normal sync |

In C1 and C2, every `run_after` must also be inside its range, counted from when the attempt failed. The attempt itself can start a few seconds later, because an idle worker sleeps between looks.

### How to run them properly

- **Comparing transactions (A and E).** Use the same bank for both runs, because each Sandbox bank gets its own transaction IDs. Do a normal sync and save a copy of the rows. Then delete that bank's transactions, clear its `transaction_cursor`, and run the check. Compare the contents by `plaid_transaction_id`, not only the row count. Leave out `id`, `created_at` and `updated_at`, and say why.
- **An empty bank proves nothing.** A new Sandbox bank may return no transactions at first. Check that a normal sync saves rows before you start.
- **Killing inside the save.** From a second `psql` session, hold the bank's row with `BEGIN; SELECT 1 FROM plaid_items WHERE id = '...' FOR NO KEY UPDATE;`. The save should block on its last step. Kill the worker, then roll back that session. This worked in a small stand-alone test, but not yet with the real sync. Confirm that the save is blocked (`pg_stat_activity` shows it waiting on a lock) before you kill it.
- **Killing after the save.** Use a temporary delay, not a row lock. Postgres could still finish an update it has already received, even after the worker is dead.
- **Contention (B) needs 200 different banks,** because only one waiting job per bank is allowed. Fake rows are fine, since the sync is a stub.
- **Remove every temporary delay, stub and forced error** before the final commit.

## 7. Hand back

- [x] A pull request marked "don't merge", with `npm run lint`, `npm run typecheck` and `npm run test` passing.
- [x] `docs/bank-sync-fault-checks.md`. For each check, give the prediction, the commands, the raw numbers, and pass or fail. Include the runs that surprised you.
- [x] A table with one row for every example in the spec, G1.1 to G7.1. Each row names the test or check that covers it and its result. Mark any that nothing covers.
- [x] A short argument for each rule, G1 to G6, that points to the code.
- [x] Any known limits you found beyond the ones in the spec.
- [x] A walkthrough for Ryan. For each new file, say what it does, why it's built that way, and three questions an interviewer could ask about it. Leave the answers out.

## 8. Run the worker inside the demo's API

Added December 30, 2026. A separate worker on Render costs $7 a month, so Ryan chose to run it inside the API, on the demo only. Everywhere else, the worker stays its own process.

- [x] Move the loop out of `worker.ts`, so the API can run the same one.
- [x] Start it in `index.ts` when `RUN_WORKER_IN_API` is `true`. It's off when the setting is missing.
- [x] When the API is told to stop, finish the current job before closing the database connection.
- [x] Document the setting in `.env.example` and `docs/DEMO_MODE.md`.
- [ ] **Ryan:** add `RUN_WORKER_IN_API` = `true` to `finapse-api` in Render's dashboard, before merging.

Done when, with the setting on, a new Sandbox bank syncs with only the API running, G4.5 passes for the API, and a job whose API was killed ends as `DONE` after a restart. With the setting off, the API must leave jobs waiting.
