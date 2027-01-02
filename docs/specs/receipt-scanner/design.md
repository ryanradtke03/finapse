# Design: scanner function and scoring script

Read [spec.md](spec.md) first.

## Where it lives

```
finapse/
  packages/receipt-scanner/     new npm workspace
    src/                        prompt, output shape, needsReview(), scanReceipt()
    eval/                       scoring script, scan script, report
    package.json

$RECEIPTS_DIR/                  OUTSIDE the repo, which is public
  photos/02-costco.jpeg
  key/02-costco.json
  scans/<run name>/02-costco.json
  scores/scores.csv             one line each time a run's score changes
  scores/<date> <run name>.txt  the full report behind that line
```

The app will later call the same `scanReceipt()` that the scoring script tests. Two copies of the prompt would make the score meaningless.

- `RECEIPTS_DIR` is an environment variable. Stop with a clear message when it's missing or when it points inside the repo.
- Use Vitest and `tsx`, as `apps/api` does. CI runs `npm run test` and `npm run typecheck` in every workspace on Node 20. The tests must pass there without the receipts and without an API key.
- `apps/api` is CommonJS and its Dockerfile doesn't copy `packages/`. Connecting the two is part of assignment 5. Don't change `apps/api` now.

## The flow

```
photo -> scanReceipt() -> scan file -+
                                     +-> scoring script -> report
photo -> person -> answer key -------+
```

The scan is saved before anything scores it. You pay for a scan once and can score it again for free.

## Answer key file

```json
{
  "checked": false,
  "merchantNames": ["Costco", "Costco Wholesale"],
  "date": "2010-08-02",
  "items": [
    { "names": ["HOM MILK 1GL", "whole milk", "milk"], "mustHave": ["milk"], "price": "2.99" }
  ],
  "subtotal": "58.22",
  "discounts_after_subtotal": [],
  "tax": "0.70",
  "tip": null,
  "total": "58.92"
}
```

- `names` are the names that count as right. `mustHave` are the words that say what the item is, and the AI needs at least one.
- `null` means it isn't printed on the receipt.
- Details, such as lines that cost 0.00, aren't in the key, because they aren't scored.
- A receipt that should be rejected has `"expected": "rejected: no total"` and no items.
- Prices are text. Compare them as whole cents, never as decimals in JavaScript, where `0.1 + 0.2` isn't `0.3`.

## Scan file

It has the run name, model, prompt version, time taken, tokens, estimated cost, the raw answer, and one outcome: `scanned` with the data, `rejected` with a reason, or `failed` with an error. Never write the API key or request headers to it.

## Scoring

| Piece | How |
|---|---|
| Names | Every word the AI used is in one accepted name, and at least one is a must-have word. Ignore capitals, punctuation and accents. Make words singular on both sides |
| Plurals | `pluralize.singular(word).replace(/ie$/, "y")`. The library alone turns "cookies" into "cooky" and leaves "cookie" alone, so those two don't match |
| Prices | Equal to the cent |
| Pairing | Each key item and each AI item is used at most once. Pair those where both the name and the price match first, then those where only the name matches. Otherwise a wrong pair can use up an item that fits another one exactly |
| Recall | Name matches divided by items in the key |
| Precision | Name matches divided by items the AI listed. If it listed none, show "n/a" |
| Prices right | Of the name matches, how many have the right price. It's a separate number, so one wrong cent doesn't hide a right name |
| Details | Not scored. If the AI lists a detail as an item, it counts as a made-up item |
| Merchant | Equal to an accepted name after removing everything except letters and numbers |
| Across receipts | Add up the counts from all receipts, then divide. Also show how many receipts passed, and how many failed to scan |

The pairing order and the separate "prices right" number are proposals, and may change.

Show counts, not only percentages: "7 of 10", because 10 receipts is a small sample.

## The scanner function

- It takes an image and returns data in a fixed shape: merchant, date, items, details, subtotal, discounts after the subtotal, tax, tip, total. Anything can be `null` when it can't be read.
- Each item has four parts: `printed` (the exact text on the receipt, such as `GV WHL MLK`), `name` (what it is in plain words), `quantity` (how many were bought, or `null` when it isn't printed) and `price` (for the whole line). Only `name` and `price` are scored. Assignment 6 looks up past corrections by `printed`.
- `details` holds the product lines that don't count toward the subtotal. Each has `printed`, the exact text on the receipt, and `price`. They're saved for bookkeeping, and nothing adds them up.
- Use the official `@anthropic-ai/sdk` with structured outputs, and check the data with Zod. Read the current [vision](https://platform.claude.com/docs/en/build-with-claude/vision) and [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) docs before writing it. Don't work from memory.
- iPhone photos are often HEIC. Convert them to JPEG on the computer before sending, because the API doesn't take HEIC. The practice photos are already JPEG.
- Check why the model stopped before using the answer. A cut-off or refused answer is `failed`, never a half-read receipt.
- Code decides "needs review" and "rejected", not the AI. `needsReview()` is a plain function with its own tests.
- The prompt is in one file with a version, such as `v1`. Changing the prompt means a new version.

## Money

| Run | Estimate on December 31, 2026 prices |
|---|---|
| The 10 practice receipts, five rounds on Haiku 5.5 | $0.09 |
| 30 receipts once on Haiku 5.5, Sonnet 5.6 and Opus 5.6 | $3.39 |

- The scan script needs `--max-usd` and stops before a call that could pass it. It has no default.
- It prints the number of photos, the model and the estimated cost, and waits for a yes.
- SDK retries cost money too. Set them on purpose and count them.
