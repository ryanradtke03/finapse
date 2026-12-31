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
