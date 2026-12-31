# Spec: crash-proof bank syncs

Status: draft, waiting for Ryan's review. Written December 30, 2026 against Finapse commit `0bc4e40`.

This file says what must be true. [design.md](design.md) says how to build it, and [tasks.md](tasks.md) gives the steps and the checks. If they disagree, this file wins.

## User story

As a Finapse user, I want my bank's transactions to arrive even if Finapse crashes or Plaid goes down, so that I don't have to notice and press "Sync now".

## The problem

Finapse starts bank syncs inside the web process and doesn't wait for them. If the process dies, the request to sync is gone and nothing tries again.

## Words used here

| Word | Meaning |
|---|---|
| Bank | One bank connection, stored as a `PlaidItem` |
| Sync | One call to the existing `syncTransactions` for one bank |
| Job | A saved request to sync one bank. It is `WAITING`, `RUNNING`, `DONE` or `FAILED` |
| Worker | A process, separate from the API, that runs jobs. On the Render demo, it runs inside the API instead |
| Hold | A worker holds a job from when it takes it until the job ends, goes back to waiting, or another worker takes over |
| Deadline | 30 seconds after the worker last took or renewed the job. After that, another worker may take over |

## Rules and examples

### G1. A sync request that Finapse accepted is never lost

A new bank is never saved without its first job.

| | Given | When | Then |
|---|---|---|---|
| G1.1 | A bank that isn't linked yet | The user connects it and the API reports success | The bank, its accounts and one `WAITING` job are all saved |
| G1.2 | Saving the job will fail | The user connects a new bank | The API reports an error, and the bank, its accounts and the job are all absent |
| G1.3 | Saving the job will fail | Plaid sends a sync webhook for a linked bank | The API answers 500, so Plaid knows to send it again |
| G1.4 | A job was saved while no worker was running | A worker starts | The job runs |
| G1.5 | The API is stopped and a job is waiting | A worker is running | The job runs |

Two cases create no job, and that's correct. Connecting a bank that's already linked syncs it during the request, as it does today. A webhook for a bank Finapse doesn't know gets a 200.

### G2. Two workers never hold the same job

| | Given | When | Then |
|---|---|---|---|
| G2.1 | 200 waiting jobs for 200 banks, and two workers | Both workers run until nothing is waiting | Every job ran exactly once |
| G2.2 | Worker A froze past its deadline and worker B took the job | Worker A wakes up | Worker A changes nothing on the job |
| G2.3 | A bank has one running job and one waiting job | Another worker looks for work | It leaves the waiting job alone until the running one ends |

### G3. Running a job again gives the same transactions as running it once

| | Given | When | Then |
|---|---|---|---|
| G3.1 | A worker is killed right after taking the job, during the Plaid download, during the save, or after the save but before `DONE` | Another worker finishes the job | The bank's transactions match a normal sync of the same bank |
| G3.2 | Worker A froze mid-sync and worker B finished the job | Worker A wakes up and carries on | There are no duplicate transactions, and the rows still match a normal sync |
| G3.3 | The user set their own category, notes and tags on a transaction | The bank's job runs again | The user's category, notes and tags are unchanged |

### G4. Every job ends, and one bad job doesn't block other banks

This holds while at least one worker is running. A job ends as `DONE` or `FAILED`.

| | Given | When | Then |
|---|---|---|---|
| G4.1 | A worker is killed mid-job and the job has attempts left | The deadline passes | Another worker takes the job and it ends as `DONE` |
| G4.2 | A worker is killed during the job's fifth attempt | The deadline passes | The job ends as `FAILED` with the reason "Worker stopped responding" |
| G4.3 | One job that always fails is queued ahead of 20 good ones | A worker runs | The 20 good jobs finish without waiting for the bad job's retries |
| G4.4 | The database becomes unreachable while a worker is running | The database comes back | The same worker process carries on taking jobs |
| G4.5 | A worker is partway through a sync | It's told to stop (SIGTERM or SIGINT) | It takes no new jobs, finishes that one as `DONE`, and exits |

### G5. Temporary errors retry, permanent errors stop, and both say why

A job gets five attempts. A crash uses one up.

| | Given | When | Then |
|---|---|---|---|
| G5.1 | Every Plaid call fails for 2 minutes | Plaid recovers | The job ends as `DONE` with no one touching it |
| G5.2 | Every Plaid call keeps failing | The job runs | It ends as `FAILED` after 5 attempts. The four waits are random, within 15 to 30, 30 to 60, 60 to 120, and 120 to 240 seconds |
| G5.3 | The bank needs the user to sign in again | The job runs | It ends as `FAILED` after 1 attempt, and the bank is marked as needing a reconnect |
| G5.4 | The stored access token can't be decrypted | The job runs | It ends as `FAILED` after 1 attempt |
| G5.5 | A Plaid call fails | Someone reads the job's reason or the worker's logs | They can tell what went wrong, and neither holds the Plaid secret or the bank's access token |
| G5.6 | Plaid hasn't prepared a new bank's transactions yet, so the first sync is empty | The job runs | It waits and tries again, with the same waits as a temporary error. It ends as `DONE` once Plaid is ready, or after 5 attempts |
| G5.7 | Plaid has sent a new bank's recent transactions, but not its older ones yet | The bank's first job ends as `DONE` | One more job for that bank is waiting, set to run 5 minutes later |

### G6. Repeated webhooks don't pile up, and none is ignored

| | Given | When | Then |
|---|---|---|---|
| G6.1 | No worker is running and the bank has no waiting job | Ten sync webhooks arrive for that bank | One job is waiting |
| G6.2 | A bank's job is running | A sync webhook arrives for that bank | A second job waits, then runs after the first one ends |
| G6.3 | A bank's job is running, and a webhook has added a second one | The first job hits a temporary error | The first ends as `FAILED` with a note that a newer job replaced it, and the newer job runs |

### G7. Ryan can see the state of the queue

| | Given | When | Then |
|---|---|---|---|
| G7.1 | Some jobs are waiting, running and failed | Ryan runs one command | It prints the count of each, and the reason for each failed job |

## Out of scope

- "Sync now", "Refresh full history" and Reconnect stay as they are. They skip the queue, so they can overlap with a worker.
- Changes to `syncTransactions`.
- Any screen or message in the web app about jobs.
- Redis, SQS, BullMQ, pg-boss or any other queue library.
- Merging to main, and anything that costs money.

## Known limits

- **A failed job stays failed.** The bank syncs again only when a new webhook arrives or the user presses "Sync now" or Reconnect. If Plaid is down for longer than the retries last (about 4 to 8 minutes), a new bank can stay empty with no message.
- **Two syncs of one bank can overlap** after a worker freezes and wakes up, or when the user presses "Sync now" during a job.
- **Insights can be up to 30 seconds old** after a worker's sync. The cache is in the API's memory, and the worker can't clear it.
- **A failed connection can leave a connection behind at Plaid.** If Plaid accepts the login but the next step fails, Finapse saves nothing and the user has to connect again.
- **Very slow banks can still miss older transactions.** If Plaid needs more than 5 minutes to prepare them, they arrive with the next webhook or "Sync now".

- **On the Render demo, a crash stops the API and the worker together.** They share a process there, so G1.5 can't hold. Jobs wait until Render restarts the API.

These were found while building:

- **A worker that wakes up can save older data over newer data.** If the bank's data changed at Plaid after worker A
  downloaded it, and A froze before saving, then A's late save puts back the older version and the older cursor. The
  bank's next sync should fetch the changes again from that cursor. This was worked out from the code, not tested, so
  G3.2 only holds as written when the data didn't change during the freeze.
- **A worker can stop after a long freeze inside the save.** If it was frozen for more than a minute, it may exit when it
  wakes. Its job is safe, but something has to start the worker again.
- **A lock held through all five attempts fails the job.** This could happen if the API froze while saving the same bank.
- **A valid but wrong `ENCRYPTION_KEY` looks like a bad token.** Every job would fail for good. The worker can only check
  that the key has the right form.
- **Every Plaid call gives up after 10 seconds,** including the API's own. If removing a bank takes longer than that, it's
  gone from Finapse but can stay connected at Plaid.
- **Nothing deletes finished jobs.** The table gains a row for every sync.

## Questions for Ryan

Each one has a default, so building can go ahead. Change this file if you pick something else.

1. **Is it OK that a job which used up its attempts waits for the next webhook or a button press?** Default: yes, as a known limit.
2. **Should the tests that need a real database run on every pull request?** Default: yes, with a Postgres service added to GitHub Actions. Otherwise, nothing catches a later change that breaks G2.
