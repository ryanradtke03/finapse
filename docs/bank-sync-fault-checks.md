# Bank sync fault checks

Checks A to E from [tasks.md](specs/bank-sync-queue/tasks.md). The predictions were committed before
any check ran.

## Predictions

Every check runs the compiled worker (`dist/worker.faults.js`) and signals the Node process itself.

- **A. Kill points.** All 20 runs end `DONE` on attempt 2, and the transactions match a normal sync.
  The deadline is 30 seconds after the claim, an idle worker looks every 2 seconds, and five banks
  share one rescuing worker. So each job should finish 28 to 40 seconds after the kill.
- **B. Contention.** Each of the 200 jobs runs once, with one worker and with two. With a 50 ms stub,
  one worker should do about 15 jobs per second, and two about 1.8 times that.
- **C1. Two-minute outage.** Attempts 1 to 3 fail. The job ends `DONE` on attempt 4 or 5, because
  attempt 4 starts 105 to 210 seconds in and attempt 5 can't start before 225.
- **C2. Outage that doesn't end.** The job ends `FAILED` after 5 attempts, 225 to 460 seconds after
  the first. The four waits are inside 15 to 30, 30 to 60, 60 to 120 and 120 to 240 seconds.
- **D. Bad job.** The 20 good jobs finish within a few seconds, while the bad one is still waiting for
  attempt 2. The bad one ends `FAILED` after 5 attempts and says that Plaid had an internal error.
- **E. Pause.** Three places to freeze worker A for longer than 30 seconds:
  - **E1, after the download and before the save.** B finishes the job. A wakes, saves the same rows
    again, and changes no job rows.
  - **E2, while waiting for Plaid.** B finishes the job. A's call has timed out or been cut off by
    the time it wakes, so its sync fails, and it changes no job rows.
  - **E3, inside the save.** This one may not go as the spec says. A holds locks on the bank's rows
    while it's frozen, so B's save should wait for them and give up. B can't finish the job until A
    wakes. After that the job should end `DONE` with matching transactions.

## Results

Run on December 30, 2026 in a cloud container, on Postgres 16 and Node 22, with several checks running
at once on separate databases. A and E used real Plaid Sandbox banks, and compared every column
except `id`, `created_at` and `updated_at`. Those three are set again whenever a row is inserted or
saved. B used a stub for the sync. C and D used a local server that answers like Plaid.

| Check | Result |
|---|---|
| A. Kill points | **Pass.** 20 of 20 `DONE` with matching transactions |
| B. Contention | **Pass.** Every job ran once |
| C1. Two-minute outage | **Pass.** 5 of 5 `DONE` |
| C2. Outage that doesn't end | **Pass.** 5 of 5 `FAILED` after 5 attempts |
| D. Bad job | **Pass.** The 20 good jobs didn't wait |
| E. Pause | **Failed inside the save, then passed after a fix** |

The numbers below were measured after the fix for E. One small change came later and wasn't fault-checked
again: rounding a new job's `run_after` down (see [Other surprises](#other-surprises)). A and B were first run before the fix
and passed then too, as did C and D.

### A. Kill points

Seconds from `kill -9` to `DONE`, for five banks with 42 transactions each. Every job ended on attempt 2.

| Killed | Rows saved when killed | Recovery (seconds) |
|---|---|---|
| Right after the claim | 0 | 31.3, 32.0, 32.5, 32.7, 32.9 |
| During the Plaid download | 0 | 31.6, 32.4, 32.7, 32.9, 33.1 |
| Inside the save | 0 | 31.6, 30.7, 29.9, 31.4, 30.9 |
| After the save, before `DONE` | 42 | 31.6, 31.0, 30.5, 30.1, 31.6 |

For "inside the save", `pg_stat_activity` showed the `UPDATE` of `plaid_items` waiting on a lock before
each kill.

### B. Contention

Three runs of 200 jobs each way. In all 12 runs, every job ran once and used one attempt.

| Stub takes | One worker (jobs per second) | Two workers (jobs per second) |
|---|---|---|
| 50 ms | 16.8, 17, 17.1 | 34, 33.8, 33.7 |
| 0 ms | 120.6, 122.9, 113.4 | 247.8, 241.5, 227 |

Two workers did about twice as much, better than the 1.8 times I predicted.

### C. Outages

Times are seconds from the first call. Each wait is counted from the failed call to the saved `run_after`,
and every one was inside its range. The worker process never stopped.

| Job | Attempts started at | Waits | Ended |
|---|---|---|---|
| C1, bank 1 | 0, 26.3, 66.4, 146.7 | 25, 40, 79.9 | `DONE` at 146.7 |
| C1, bank 2 | 0.1, 28.3, 62.4, 126.6 | 27.7, 32.4, 63.8 | `DONE` at 126.6 |
| C1, bank 3 | 0.1, 26.3, 66.4, 176.8 | 24.2, 38.6, 109.2 | `DONE` at 176.8 |
| C1, bank 4 | 0.1, 24.3, 58.4, 170.8 | 22.8, 32.7, 111.2 | `DONE` at 170.8 |
| C1, bank 5 | 0.2, 22.3, 54.4, 144.7 | 21.2, 30.4, 88.9 | `DONE` at 144.7 |
| C2, bank 1 | 0, 30.3, 68.5, 186.9, 329.2 | 28.5, 37.7, 116.6, 141.4 | `FAILED` at 329.2 |
| C2, bank 2 | 0.1, 18.2, 74.5, 148.7, 275.1 | 16.9, 54.4, 74.2, 124.5 | `FAILED` at 275.1 |
| C2, bank 3 | 0.1, 20.2, 78.5, 150.7, 371.3 | 18.9, 57.4, 71.7, 220.2 | `FAILED` at 371.3 |
| C2, bank 4 | 0.1, 16.2, 62.4, 174.8, 379.4 | 15.7, 44.8, 112.4, 203.1 | `FAILED` at 379.4 |
| C2, bank 5 | 0.2, 26.3, 74.5, 146.7, 333.2 | 25.7, 46.4, 70.8, 185.8 | `FAILED` at 333.2 |

The failed jobs say "Plaid returned 500 (INTERNAL_SERVER_ERROR)". In C1, attempt 4 was late enough every time, so
no job needed its fifth.

### D. Bad job

The last of the 20 good jobs was `DONE` 0.5 seconds after the bad job's first call. The bad job was then still waiting
for attempt 2. It ended `FAILED` at 371.8 seconds, after attempts at 0, 18.5, 66.7, 168.9, 371.8, with the reason
"Plaid returned 500 (INTERNAL_SERVER_ERROR)".

### E. Pause

**What went wrong.** Worker A was frozen inside the save, after its last write and before its commit.
Postgres kept its locks. Worker B took the job over, then waited for those locks and kept renewing the job.
After 180 seconds, B was still stuck, and another bank's job that was already due hadn't started. This broke
G4, because one frozen worker blocked every bank. My prediction was wrong too: I expected B's save to give up,
but Prisma's 60-second limit can't interrupt a query that is waiting for a lock.

**The fix.** The worker now sets two limits in Postgres (`src/db/lockLimits.ts`). A transaction that is idle
for 30 seconds is ended, and a query waits at most 30 seconds for a lock.

| A was frozen | For (seconds) | B finished after (seconds) | Job rows A changed | Final rows |
|---|---|---|---|---|
| E1, after the download | 40.0 | 31.9 | 0 | Match, no duplicates |
| E2, waiting for Plaid | 40.0 | 31.2 | 0 | Match, no duplicates |
| E3, inside the save | 45.1 | 31.8 | 0 | Match, no duplicates |
| E3 | 65.2 | 31.5 | 0 | Match, no duplicates |
| E3 | 110.0 | 31.5 | 0 | Match, no duplicates |
| E3 | 180.1 | 31.8 | 0 | Match, no duplicates |

In every E3 run, the other bank's job finished while A was still frozen.

**After a long freeze inside the save, worker A stops.** When it woke after more than 60 seconds, Prisma
threw an error from a timer, where the job's error handling can't catch it. In one run the sync then never
ended. The worker now logs the error and exits with code 1, as if it had crashed, so something has to start it
again. One earlier 110-second run ended normally, so this depends on timing.

**Something else holds the locks.** With one worker, I held a bank's row for 50 seconds from `psql`, as a
frozen API could. The sync failed after 30 seconds with "Database error (DriverAdapterError 55P03)", another
bank's job finished at 30.1 seconds, and the first job was `DONE` on attempt 2. If the lock lasts longer than
all five attempts, the job ends as `FAILED`. I worked that out from the code and didn't run it.

## Other surprises

- Two normal syncs of the same new bank sometimes differed. In two cases the second had 28 more rows, because
  Plaid was still sending older transactions. In another, both had 42 rows, but 26 of them were new or
  changed, and I hadn't logged enough to say why. In a fourth, I only logged that they differed. The checks now wait until two syncs in a row match.
- One E run was thrown away, because I started a second one on the same database by mistake.
- A database test failed once in GitHub Actions. Postgres rounds `run_after` to the nearest millisecond, so about
  half of new jobs were due up to half a millisecond in the future, and an immediate claim could miss one. In
  practice that only meant a two-second wait for the worker's next look. New jobs are now rounded down, with a test.
