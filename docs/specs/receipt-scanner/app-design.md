# Design: receipts in the app

Read [spec.md](spec.md) first. [design.md](design.md) covers the scanner and its score. This file covers what happens around it: uploading, saving, scanning in the background, checking and matching.

Ryan made the choices marked **Decided** on January 1, 2027. Claude drafted the rest from them and from the code at `32cb054`. Nothing here is built yet.

## The flow

```mermaid
flowchart LR
  subgraph Browser
    U[Upload a photo]
    C[Check screen]
  end
  subgraph API
    S[Save photo, receipt and job]
    K[Confirm]
    M[Look for the bank charge]
  end
  subgraph Worker
    J[Scan loop]
    B[Bank sync loop]
  end
  AI[Claude]
  U --> S --> J
  J <--> AI
  J --> C --> K --> M
  B --> M
```

Uploading only saves. The scan happens in the worker, so closing the tab loses nothing.

## Tables

### `receipts`, one row per purchase

| Column | Why it exists |
|---|---|
| `id` | Names the receipt in its web address |
| `user_id` | Every query filters on it, so nobody sees someone else's (R7). Deleting the user deletes the row |
| `status` | `SCANNING`, `TO_CHECK`, `CONFIRMED`, `REJECTED` or `FAILED` |
| `transaction_id` | The match, or null. If the transaction is deleted it becomes null, and the receipt stays (R9) |
| `merchant`, `date` | What matching compares |
| `subtotal`, `discounts_after_subtotal`, `tax`, `tip`, `fees` | The adds-up check. `fees` is separate because a fee isn't an item (R20) |
| `total` | What the user's card paid (R18). Matching compares it |
| `currency` | `USD` unless the user changes it. Only USD receipts are matched |
| `scan_answer` | The AI's whole answer as JSON, never changed. Together with the columns above it keeps both answers when the user corrects something |
| `scan_model`, `prompt_version` | Which model and prompt read it, so scores and mistakes can be traced |
| `file_hash` | SHA-256 of the uploaded file. Finds an exact copy (R4) |
| `is_extra_copy` | True when the user chose to add a duplicate anyway |
| `replaces_id` | The receipt this one will replace once it's confirmed (R12), or null. Becomes null if that receipt is deleted first |
| `created_at`, `updated_at` | As on the other tables |

| Index | Why it exists |
|---|---|
| Unique `transaction_id` | One receipt per charge, even if two are matched at the same moment |
| Unique `user_id, file_hash` where `is_extra_copy` is false | The same photo uploaded twice at the same moment is saved once |
| `user_id, date` | The receipt list, and finding duplicates by merchant, date and total |

### `receipt_items`, one row per line

**Decided:** items get their own table, not a JSON list inside the receipt. Fixing one item, looking up past fixes and adding up one product all work on single items.

| Column | Why it exists |
|---|---|
| `id`, `receipt_id` | Deleting the receipt deletes its items |
| `position` | Keeps the order printed on the receipt |
| `kind` | `ITEM` or `DETAIL`. Details are saved but never added up (R15) |
| `printed` | The exact text, such as `GV WHL MLK`. Step 6 looks up past corrections by it |
| `name`, `quantity`, `price` | The current answer. Price is for the whole line |
| `scanned_name`, `scanned_price` | What the AI said. Different from `name` or `price` means the user corrected it. Null on a line the user added |

Index: `receipt_id, position`.

### `receipt_photos`, one row per receipt

**Decided:** photos live in Postgres, in their own table, so listing receipts never loads them.

| Column | Why it exists |
|---|---|
| `receipt_id` | The primary key. Deleting the receipt deletes the photo in the same step (R13) |
| `jpeg` | The photo as bytes |

### `scan_jobs`, one row per scan

**Decided:** a new table. `sync_jobs` needs a bank in every row, and its crash tests have already passed. Making the bank optional would change its "one waiting job per bank" rule and its claim query, and a mistake there would break bank syncs.

It has the same columns as `sync_jobs`, with `receipt_id` instead of `plaid_item_id`. A unique index allows one `WAITING` or `RUNNING` job per receipt, so pressing "try again" twice starts one scan. An index on `status, run_after` finds the next job.

## Five receipts as rows

These are made up, because real receipts never go in the repo.

| | merchant | subtotal | discounts | tax | tip | fees | total |
|---|---|---|---|---|---|---|---|
| 1. Coupon | Fresh Mart | 2.49 | | | | | 2.49 |
| 2. Detail | Green Bowl | 6.00 | | | | | 6.00 |
| 3. Discount after the subtotal (R16) | Corner Deli | 17.40 | 0.87 | 1.49 | | | 18.02 |
| 4. Fee | Juice Bar | 10.00 | | 0.80 | | 0.32 | 11.12 |
| 5. Split bill | Noodle House | 40.00 | | 3.00 | | | 21.50 |

| Receipt | kind | printed | name | price |
|---|---|---|---|---|
| 1 | ITEM | GV WHL MLK | whole milk | 3.49 |
| 1 | ITEM | MFR COUPON | manufacturer coupon | -1.00 |
| 2 | ITEM | PESTO CHICKEN | pesto chicken | 6.00 |
| 2 | DETAIL | NO: CHEESE | | 0.00 |
| 3 | ITEM | CATERING TRAY | catering tray | 17.40 |
| 4 | ITEM | GREEN JUICE | green juice | 10.00 |
| 5 | ITEM | PAD THAI | pad thai | 20.00 |
| 5 | ITEM | GREEN CURRY | green curry | 20.00 |

Receipt 5 doesn't add up, and that's right: the bill was 43.00 and two cards each paid half.

## How a receipt moves

| From | To | When | Who |
|---|---|---|---|
| New | `SCANNING` | A photo is uploaded. The receipt, photo and job are saved together | API |
| `SCANNING` | `TO_CHECK` | The scan worked | Worker |
| `SCANNING` | `REJECTED` | No total could be read (R8) | Worker |
| `SCANNING` | `FAILED` | The third try failed (R21) | Worker |
| `REJECTED` or `FAILED` | `SCANNING` | The user presses "try again" | API |
| `TO_CHECK` | `CONFIRMED` | The user presses Confirm (R19) | API |
| Any | Deleted | The user deletes it, or the receipt that replaces it is confirmed (R12) | API |

**Decided:** every scan is checked by the user. On Ryan's own 30 receipts, about half of the ones v5 got wrong weren't flagged "needs review". The flag still shows on the check screen, and points at numbers that don't add up. It's worked out from the numbers each time, so it isn't a column.

## The scan job

It moves between `WAITING`, `RUNNING`, `DONE` and `FAILED` the way [bank sync jobs](../bank-sync-queue/design.md) do, with the same 30 second lock renewed every 10 seconds. What's different:

| Setting | Value | Why |
|---|---|---|
| Tries | 3 | **Decided.** One try is one paid call, because `scanReceipt()` turns off the SDK's own retries |
| Time limit on a call | 2 minutes | The SDK waits much longer by default. Check it against the saved scan times before building |
| Wait before a retry | 30 to 60 seconds, then double | An AI outage is rarely over in a second |

- A `failed` outcome (outage, refused, cut off, wrong shape) is tried again. A `rejected` one isn't, because the same photo would be rejected again.
- **Saving the result is one database transaction:** fill in the receipt, replace its items, mark the job done. It only goes through if this worker still holds the job, so a worker that froze and woke up can't overwrite anything.
- **Two loops, decided:** the worker process runs one loop for bank syncs and one for scans, side by side. Fifty scans can't hold up a bank, and a slow sync can't hold up a scan. Each loop does one job at a time.

**If the worker dies after the AI answers but before the save,** the scan is paid for again. It can't be fully avoided, because the AI call and the database save can't be one step. It never makes a second receipt, because the result goes onto the row that already exists.

**The most one receipt can cost** is about $0.03: 3 tries at $0.009, which is the biggest photo and the longest answer on Haiku 5.5 (`mostPerScan()`). A normal scan is about $0.001. Each press of "try again" allows 3 more.

## The adds-up check

`needsReview()` checks that the items add up to the subtotal, and that items - discounts + tax + tip equals the total. `fees` joins the second sum. The scanner has no field for fees, so the user types one in on the check screen until a later prompt version reads it.

On a split bill, the user types their share into `total` (**decided**). The check still says the numbers don't add up, and the user can confirm anyway.

## Finding the bank charge

It runs when a receipt is confirmed, and after each bank sync for every confirmed USD receipt without a match (R11).

1. Take the user's own bank charges with no receipt, dated within 3 days of the receipt, before or after.
2. Keep those with exactly the same amount, compared as whole cents.
3. Compare names, using the bank's `merchant_name`, or `name` when that's empty. Make both lowercase, and remove punctuation and store numbers.

| What's left | What happens |
|---|---|
| One, with the same name | Link it (R3) |
| One, with a different name | Show it and ask (R14) |
| Two or more | Show them and ask (R10) |
| None, but the same name within 3 days at another amount | Show it and ask (R2) |
| Nothing | Save without a match, and look again after the next sync (R11) |

Finapse only asks. It never picks the closest one.

### When a pending charge posts

Plaid removes the pending transaction and adds a posted one with a new ID. The posted one usually names the old one in `pending_transaction_id`, which the sync ignores today. [Issue 63](https://github.com/ryanradtke03/finapse/issues/63) uses it to keep notes, tags and categories. The receipt's link moves in the same place, before the old row is deleted (R6). It moves even if the amount changed, because a tip may have been added.

If the bank doesn't say what replaced it, the link becomes null, and the receipt is matched again like any other (R9).

**Decided:** both this and matching after a sync are added to `syncTransactions`. Issue 63 is built first. Matching runs after the sync has saved, and an error in it is logged, never thrown, so it can't fail a bank sync.

## Duplicates

- **Same file:** found at upload by `file_hash`, before anything is paid for.
- **Same merchant, date and total:** found when the scan is done, and shown on the check screen. The scanner doesn't read a time, so the other three are enough.

Both ask what R4 says: replace, add as well, or close. After a scan there are already two receipts, so the buttons mean:

| Button | What happens |
|---|---|
| Replace | **Decided:** the new receipt takes the old one's place. In one transaction, the old one is deleted, the new one gets its bank charge, and the new one is confirmed. If the old one had no charge, matching looks for one |
| Add as well | The new one is confirmed like any other, and the old one stays |
| Close | Nothing changes. The new one stays in `TO_CHECK`, where the user can also delete it |

## Replacing a receipt

**Decided:** the old receipt stays as it is until the new one is confirmed, so a blurry photo can't ruin a good receipt.

A new photo is a new receipt, with `replaces_id` pointing at the old one. It's scanned and checked like any other. When it's confirmed, the same step as "Replace" above runs: the old one is deleted, and its bank charge moves to the new one. If the new scan fails, the user tries again or deletes it, and the old one was never touched.

The new file may be the same as the old one, so it's saved with `is_extra_copy` set to true. Confirming sets it back to false, once the old one is gone.

## Photos

- **Who can read one:** only the receipt's owner, through the API. Anyone else gets "not found" (R7). The photo is also sent to Claude to be read.
- **Before saving:** the API makes a new JPEG from the upload, turned the right way up and without its hidden data, which can include GPS. The original file isn't kept.
- **Size:** aim for about half a MB. The scores came from unshrunk photos, so scan the practice receipts at the chosen size before settling on it. That costs about a cent.
- **Deleted:** with the receipt, or with the account. Database backups keep a copy until they expire.

## Spending isn't counted twice

Spending totals only ever add up transactions. Receipt items are never turned into transactions. A view such as "milk this month" adds up `receipt_items` from confirmed receipts, is shown apart from the totals, and doesn't include tax, tip or fees.

## The public demo

Receipt routes answer 403 when `DEMO_MODE` is on, through the existing `blockInDemoMode`, and the scan loop doesn't start. Otherwise anyone could spend Ryan's API credit. Without an `ANTHROPIC_API_KEY`, scanning is off too.

## Choices that were turned down

| Turned down | Why | What would change that |
|---|---|---|
| Items as JSON inside the receipt | Hard to fix, search and add up single items | Only ever showing a whole receipt at once |
| One queue for banks and scans | Risks a queue that's already tested | A third kind of job |
| Photos in S3 | Another account and keys, and a delete can half-fail | Many users, or photos filling the database |
| Asking before paying for a scan again | Someone has to come back and press a button, to save a tenth of a cent | Scans that cost dollars |

## Before building

- `apps/api` is CommonJS and the scanner package is an ES module, so the API can't simply import it. `apps/api/Dockerfile` doesn't copy `packages/` either. Task 4 in [tasks.md](tasks.md) connects the two without a second copy of the prompt.
- iPhones save HEIC, which Claude doesn't take. Find out which browsers convert it on upload, and show a clear message for the rest.
