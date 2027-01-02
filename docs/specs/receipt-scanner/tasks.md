# Tasks: receipts in the app

Drafted by Claude on January 1, 2027, for Ryan to correct. Read [spec.md](spec.md) and [app-design.md](app-design.md) first. Codes such as R7 are rules in the spec.

## Rules for every task

- One task, one pull request into `receipt-scanner`. Ryan reads every line before merging. Nothing goes to main until task 13, because main deploys the public demo.
- Do only what the task says. If it's unclear, or a rule looks wrong, stop and ask Ryan.
- Tests never call Claude or Plaid. Use a fake client or a saved answer, made from invented receipts.
- No real receipts, photos or answer keys in the repo. It's public.
- Money is `Decimal(12, 2)` in the database and whole cents in code. Never add prices as JavaScript decimals.
- `syncTransactions` changes only in tasks 3 and 9, and only as written there.
- `npm run lint`, `npm run typecheck` and `npm run test` pass. New code in the API goes in `apps/api/src/features/receipt/`.

## The list

| # | Task | Who | Needs | Rules |
|---|---|---|---|---|
| 1 | Find the matching charge | Ryan | | R2, R3, R10, R11, R14, R22 |
| 2 | Fees in the adds-up check | Ryan | | R1, R17, R18, R20 |
| 3 | Keep edits when a pending charge posts | Ryan | | Issue 63 |
| 4 | Use the scanner from the API | Agent | | |
| 5 | Tables | Agent | | R7, R13 |
| 6 | Upload, photo and delete | Agent | 5 | R4, R7, R12, R13 |
| 7 | The scan job | Agent | 4, 5 | R5, R8, R15, R16, R19, R21 |
| 8 | Check, fix and confirm | Agent | 2, 6, 7 | R12, R18, R19, R20 |
| 9 | Connect the matching | Ryan | 1, 3, 8 | R2, R3, R6, R9, R10, R11, R14 |
| 10 | Upload and check screens | Agent | 8 | R1, R4, R5, R8, R12, R18, R19, R20 |
| 11 | Matching on the screens | Agent | 9, 10 | R2, R10, R11, R14 |
| 12 | Fault checks | Ryan and an agent | 9 | R4, R6, R7, R21 |
| 13 | Real scans, then main | Ryan | 11, 12 | All |

## Names

Tasks call each other's functions, so everyone uses these names. Paths are in `apps/api/src/features/receipt/` unless they say otherwise.

| File | Functions | Task |
|---|---|---|
| `receipt.route.ts`, `receipt.controller.ts` | One handler per route, such as `uploadReceiptHandler` | 6, 8, 9 |
| `receipt.photo.ts` | `preparePhoto`, `getPhoto` | 6 |
| `receipt.service.ts` | `createReceipt`, `deleteReceipt` | 6 |
| | `saveScan` | 7 |
| | `getReceipt`, `findDuplicates`, `updateReceipt`, `confirmReceipt`, `replaceReceipt`, `retryReceipt` | 8 |
| | `matchReceipt`, `findCharges`, `matchWaitingReceipts`, `chooseMatch`, `removeMatch`, `moveReceiptLink` | 9 |
| `receipt.jobs.ts` | `enqueueScan` (built in task 6), `claimScanJob`, `renewScanJob`, `retryScanLater`, `failScan`, `failAbandonedScans` | 7 |
| `receipt.worker.ts` | `runNextScan` | 7 |
| `receipt.match.ts` | `findMatch` | 1 |
| `../plaid/plaid.service.ts` | `carryOverEdits` | 3 |
| `apps/web/src/api/receipts.ts` | One function per route | 10, 11 |
| `apps/web/src/components/receipts/` | `UploadButton`, `CheckScreen`, `DuplicateDialog` | 10 |
| | `MatchPicker` | 11 |

Task 6 needs `enqueueScan`, which only adds a row, so build that one function there.

## 1. Find the matching charge (Ryan)

A plain function in `receipt.match.ts`. It takes one receipt and a list of charges, and doesn't touch the database.

- [ ] It returns one of: `link` with one charge, `ask` with one or more charges, or `none`.
- [ ] Follow the steps and the table under "Finding the bank charge" in the design.
- [ ] It returns `none` for any currency except USD (R22).

Done when there's a test for each rule in the list, and for: exactly 3 days before and after, 4 days, a refund (a negative bank amount), and a bank charge with no `merchant_name`.

## 2. Fees in the adds-up check (Ryan)

- [ ] In the scanner package, move the sums in `needsReview()` into a function that also takes `fees`. The scanner itself passes no fees.

Done when R1, R17, R18 and R20 each have a test, and the tests that exist today still pass unchanged. The prompt and the scores must not change.

## 3. Keep edits when a pending charge posts (Ryan)

- [ ] Build [issue 63](https://github.com/ryanradtke03/finapse/issues/63) as written there, with its tests. It doesn't involve receipts yet.

## 4. Use the scanner from the API (agent)

- [ ] Give the scanner package an `src/index.ts` that exports `scanReceipt`, `PROMPT`, `decideOutcome` and the types.
- [ ] Add a build that compiles `src/` to CommonJS in `dist/`, and remove `"type": "module"`. Claude tried this on January 1, 2027: the compiled API could import it on Node 20 and 22, and the package's tests and `score` script still ran.
- [ ] Build the package before the API in the root scripts, CI, `apps/api/Dockerfile` and `render.yaml`. Don't change anything else in `render.yaml`.
- [ ] **Ryan:** change the build command in Render's dashboard too, before task 13. Don't sync the Blueprint, because it could downgrade the paid services.

Done when the compiled API can import `PROMPT` from the package on Node 20, and the prompt still exists in only one file.

## 5. Tables (agent)

- [ ] Add the four tables, their indexes and one migration, exactly as the design lists them.
- [ ] Deleting a user deletes their receipts. Deleting a receipt deletes its items, photo and jobs. Deleting a transaction only empties `transaction_id`.

Done when database tests (`npm run test:db`) show each of those deletes, and that the three unique indexes refuse a second row.

## 6. Upload, photo and delete (agent)

Every route below needs a signed-in user, finds the receipt by its ID and the user's ID together, and answers 404 otherwise (R7). Every route is blocked in `DEMO_MODE`, or when there's no `ANTHROPIC_API_KEY`.

| Route | What it does |
|---|---|
| `POST /receipt` | Takes one image as the request body, at most 10 MB. Saves the receipt, photo and job in one transaction, and answers 202 with the ID |
| `POST /receipt?extraCopy=true` | The same, after the user chose to add a duplicate |
| `POST /receipt?replaces=<old ID>` | The same, for a new photo of a saved receipt (R12). Sets `replaces_id` and `is_extra_copy`. The old receipt doesn't change |
| `GET /receipt/:id/photo` | The photo, with `Cache-Control: private, no-store` |
| `DELETE /receipt/:id` | Deletes it |

- [ ] The same file again answers 409 with the saved receipt's ID, and saves nothing (R4). Two uploads at the same moment must give one 202 and one 409.
- [ ] Use `sharp` to make the JPEG: turned upright, longest side 2,000 pixels, hidden data removed. Put the size in one constant, because task 13 may change it.
- [ ] A file that can't be read as an image answers 400. For HEIC, the message says to send a JPEG.

Done when tests cover every row and bullet, including a photo with GPS in it that comes out without.

## 7. The scan job (agent)

- [ ] `receipt.jobs.ts` and `receipt.worker.ts` follow `plaid.jobs.ts` and `plaid.worker.ts`, with the settings in the design. Don't change the bank ones, except to let `runWorker` take the function that runs a job.
- [ ] Start a second loop beside the bank one, in both `worker.ts` and `index.ts`. Not in `DEMO_MODE`, and not without an API key. On shutdown, both loops finish their current job.
- [ ] Limit one call to Claude to 2 minutes.
- [ ] Save the result in one transaction that only goes through if this worker still holds the job. `scan_answer` gets the AI's whole answer.
- [ ] `failed` is tried again, up to 3 tries. `rejected` isn't.

Done when tests with a fake client cover each way out of `SCANNING` in the design's table, a worker that lost its job saving nothing, and a bank sync finishing while a scan is stuck.

## 8. Check, fix and confirm (agent)

| Route | What it does |
|---|---|
| `GET /receipt` and `GET /receipt/:id` | The list, and one receipt with its items, whether its numbers add up, and any saved receipt with the same merchant, date and total |
| `POST /receipt/:id/confirm?replace=<old ID>` | Confirms this one in place of a duplicate. A receipt with `replaces_id` does the same without the `?replace`. It works as "Duplicates" in the design says. Both must belong to the user, or it answers 404. If anything fails, neither receipt changes |
| `PATCH /receipt/:id` | Saves fixes to the receipt and its items, including fees, currency and total. The `scanned_` columns and `scan_answer` never change |
| `POST /receipt/:id/confirm` | `TO_CHECK` to `CONFIRMED`. It works even if the numbers don't add up. It needs a merchant, date and total |
| `POST /receipt/:id/retry` | Scans a `FAILED` or `REJECTED` one again |

- [ ] A move that isn't in the design's table answers 409.
- [ ] A receipt being replaced isn't shown as a duplicate of the new one.
- [ ] Use the function from task 2. Don't write a second adds-up check.

Done when tests cover each route, each refused move, and user B getting 404 from all of them.

## 9. Connect the matching (Ryan)

- [ ] When a receipt is confirmed, run task 1's function on the user's charges that have no receipt. `link` saves the link. `ask` saves nothing.
- [ ] Do the same at the end of `syncTransactions`, after its save, for every confirmed receipt without a match. Log an error there, never throw it.
- [ ] In issue 63's code, move the receipt's link to the posted charge before the pending one is deleted, even if the amount changed (R6).
- [ ] Add `GET /receipt/:id/matches` for the charges to ask about, and `PUT` and `DELETE /receipt/:id/match` to choose or remove one. All three check that the charge belongs to the user.

Done when database tests cover R6, R9 and R11, two receipts trying to link one charge at the same moment, and a matching error that doesn't fail the sync.

## 10. Upload and check screens (agent)

- [ ] A Receipts page with an upload button and a list. It's hidden in demo mode. Reuse `src/components/ui/` and the design tokens, as `docs/web.md` says.
- [ ] While a receipt is scanning, the page looks again every 3 seconds, and stops when it's done or the page closes.
- [ ] The check screen shows the photo beside fields for everything the user can change. When the numbers don't add up, it says by how much, and Confirm still works.
- [ ] Rejected and failed receipts say what to do next. A duplicate offers replace, add as well, or close, and each does what "Duplicates" in the design says.

Done when each rule in the list can be seen working with a fake AI answer, on a phone-sized screen and a desktop one, with screenshots in the pull request.

## 11. Matching on the screens (agent)

- [ ] A receipt shows its bank charge, the charges to choose from, or "no charge yet". The user can choose one or remove the link.
- [ ] A transaction's details show its receipt and items.

Done when each rule in the list can be seen working, and the spending totals are the same before and after a receipt is linked.

## 12. Fault checks

Run checks A to E from tab "5. App" of the plan, with a fake AI answer, in the `finapse_faults` environment from the bank sync work. Write down what you expect before each run. Report only what was measured.

Done when `docs/receipt-fault-checks.md` has the prediction, commands, raw numbers and result for each one.

## 13. Real scans, then main (Ryan)

- [ ] Score the 10 practice receipts at the size from task 6, twice, and compare with v5's saved scores. If it does worse, try a bigger size. About a cent a run.
- [ ] Upload three practice receipts in the app, from photo to matched or saved without a match.
- [ ] A table with every spec rule, R1 to R22, and the test or check that covers it.
- [ ] Check that `DEMO_MODE` is on in Render, then merge to main. Check that the demo has no Receipts page and that `POST /receipt` answers 403.

## Corrections to the draft

| Task | What was missing | Ryan's correction |
|---|---|---|
| 8 | What "replace" does when a duplicate is only found after the scan, when there are already two receipts | The old one is disconnected from its bank charge, and the new one takes its place |
| 6, 8 | What happens to a good receipt when its new photo can't be read | The good one is kept until the new one works |
