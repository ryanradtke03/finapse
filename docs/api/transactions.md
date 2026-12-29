# Transactions

Browse, filter, summarize, and annotate transactions, plus manual entries.
All routes are mounted under `/api/v1/transaction` and **require authentication**.

`amount` is **signed**: positive = spending (outflow), negative = income
(inflow). Summary totals reflect the entire filtered set. See
[what counts as spending](#what-counts-as-spending) for the exceptions.

Category ids are listed in `packages/types/src/index.ts`. `effectiveCategory` is the
one to show: the user's choice (`userCategory`), else Plaid's mapped to ours.

### What counts as spending

Anything in Transfers is left out of the summary, unless it is asked for by
category. The user can move any transaction in or out of it. By default:

| Transaction | Counted as |
| ----------- | ---------- |
| Paying a connected card | Transfer. Its purchases are already counted |
| Paying a card that isn't connected | Spending, in Debt & fees |
| Payments to people (Venmo, Zelle), wires and ATM cash | Spending, in Other |
| The same, when the money arrives in another connected account | Transfer |
| Savings and investment transfers, and transfers in | Transfer |
| Loan payouts | Transfer |
| Refunds (money in under a spending category) | Less spending in that category |

A transfer is recognized by the same amount arriving in another connected account
within 5 days (`apps/api/src/features/transaction/transfers.ts`). A payment
newer than that counts as a transfer while a card is connected, since the card's
side can post later.

A refund for something bought in an earlier period can take a category's `total`,
a day's `spending` or `totalSpent` below zero.

---

## `GET /transaction`

Filtered, paginated list of the caller's transactions, plus totals for the whole
filtered set.

**Query parameters**

| Param                 | Type              | Default | Notes                              |
| --------------------- | ----------------- | ------- | ---------------------------------- |
| `accountId`           | string \| string[]| —       | One or more accounts               |
| `startDate` / `endDate` | string (ISO date) | —     | Inclusive date range               |
| `search`              | string            | —       | Case-insensitive name / merchant   |
| `category`            | string \| string[]| —       | One or more category ids. A main category includes its subcategories |
| `subscriptions`       | `true`            | —       | Only transactions tagged as subscriptions |
| `limit`               | number            | `20`    | Page size, hard cap `100`          |
| `cursor`              | string            | —       | Cursor from a prior response       |

**Response** `200 OK`

```json
{
  "transactions": [
    { "id": "t_1", "date": "2026-08-05T00:00:00.000Z", "name": "Netflix", "merchantName": "Netflix", "amount": "15.49", "effectiveCategory": "ENTERTAINMENT", "isRecurring": true, "accountId": "a_1", "pending": false }
  ],
  "nextCursor": "t_1",
  "totalAmount": 3473.01,
  "totalCount": 233
}
```

```bash
curl "http://localhost:3001/api/v1/transaction?search=netflix&limit=25" -b cookies.txt
```

---

## `POST /transaction`

Create a manual transaction (`source = MANUAL`).

**Request body**

| Field       | Type     | Required | Notes                                          |
| ----------- | -------- | -------- | ---------------------------------------------- |
| `accountId` | string   | yes      | Account to attach to                           |
| `amount`    | number   | yes      | Signed, non-zero (positive = expense)          |
| `date`      | string   | yes      | Parseable date                                 |
| `name`      | string   | yes      | Description                                    |
| `category`  | string   | yes      | A category id, such as `HOUSING_RENT`          |
| `notes`     | string   | no       | Nullable                                       |
| `tags`      | string[] | no       |                                                |

```json
{ "accountId": "a_1", "amount": 42.5, "date": "2026-08-05", "name": "Farmers Market", "category": "GROCERIES" }
```

**Response** `201 Created` → `{ "transaction": { ... } }`

**Errors:** `400` invalid body (first field error is surfaced as the message).

---

## `GET /transaction/summary`

Aggregated spending/income for the dashboard.

**Query parameters:** `startDate`, `endDate`, `accountId` (multi), `category` (multi), `subscriptions`.

**Response** `200 OK`

```json
{
  "summary": {
    "byCategory": [ { "category": "HOUSING_RENT", "total": 1750.0, "count": 1 } ],
    "byDay": [ { "date": "2026-08-01", "spending": 120.0, "income": 0 } ],
    "totalSpent": 3473.01,
    "totalIncome": 4800.0
  }
}
```

```bash
curl "http://localhost:3001/api/v1/transaction/summary?startDate=2026-08-01&endDate=2026-08-31" -b cookies.txt
```

---

## `GET /transaction/trends`

Up to three main categories that are well above or below the user's usual, biggest change
first. Uses the same [spending rules](#what-counts-as-spending) as the summary.

**Query parameters:** `today` (required, the user's own date as `YYYY-MM-DD`), `accountId` (multi).

**Response** `200 OK`

```json
{
  "trends": {
    "period": { "startDate": "2026-08-01", "endDate": "2026-08-18" },
    "isFullMonth": false,
    "hasEnoughHistory": true,
    "startsOn": null,
    "changes": [{ "category": "DINING", "current": 310.0, "usual": 190.0 }]
  }
}
```

- "Usual" is the median of up to six earlier months, each counted up to the same day. It
  needs three, or `hasEnoughHistory` is `false` and `startsOn` says when there will be enough.
- Only months that every account used for spending has history for are counted, so adding a
  bank doesn't look like a jump in spending.
- A category is listed when it is off by at least $25 and 20%.
- Housing, Bills & utilities and Debt & fees are left out while the month is running, since a
  bill posting late would look like a change.
- For the first 7 days of a month, `period` is the whole month before (`isFullMonth`).

**Errors:** `400` if `today` is missing or isn't a date.

---

## `GET /transaction/categories`

Distinct categories present in the caller's transactions (for filter menus).

**Response** `200 OK` → `{ "categories": ["DINING", "GROCERIES", "HOUSING_RENT", ...] }`

---

## `GET /transaction/:id`

Fetch a single transaction, including a resolved `isRecurring` flag.

**Response** `200 OK` → `{ "transaction": { ... } }`

**Errors:** `404` if not found / not owned.

---

## `PATCH /transaction/:id`

Update the user category, notes, or tags. Optionally create a merchant rule.

**Request body** (at least one field required)

| Field             | Type            | Notes                                                        |
| ----------------- | --------------- | ------------------------------------------------------------ |
| `category`        | string \| null  | Sets the user override; `null` clears it                     |
| `notes`           | string \| null  |                                                              |
| `tags`            | string[]        |                                                              |
| `applyToMerchant` | `"future"` \| `"all"` | Also create a merchant rule; `"all"` back-fills existing rows |

```json
{ "category": "DINING", "applyToMerchant": "all" }
```

**Response** `200 OK` → `{ "transaction": { ... } }`

**Errors:** `400` empty/invalid body · `404` not found / not owned.

---

## `DELETE /transaction/:id`

Delete a transaction. Only `MANUAL` transactions can be deleted — a synced row
would just reappear on the next Plaid sync.

**Response** `204 No Content`

**Errors:** `404` not found / not owned · `400`/`409` if the row is Plaid-sourced.

```bash
curl -X DELETE http://localhost:3001/api/v1/transaction/t_1 -b cookies.txt
```
