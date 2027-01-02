# Spec: receipt scanner

Decided by Ryan on January 1, 2027, with wording drafted by Claude. Written against Finapse commit `32cb054`.

This file says what must be true. [design.md](design.md) says how to build the first part, and [app-design.md](app-design.md) the rest. If they disagree, this file wins. If a rule here is wrong or can't be met, stop and ask Ryan.

## What gets built now

**Now:** the scanner function, and the script that scores it. That's assignments 1 to 3. There's no upload button, database or queue.

**Later, don't build yet:** saving receipts, duplicates, bank matching and the screens. They're in the second rules table, so the scanner doesn't block them.

## User story

As a user, I want to upload receipts and see them on the transaction, so that I can get a further breakdown of things like grocery shopping and have fewer paper receipts lying around.

## Words used here

| Word | Meaning |
|---|---|
| Receipt | The record of one purchase from one merchant, read from one photo |
| Item | Any line with its own price that counts toward the subtotal. Bag fees and coupons are items. A line that costs 0.00 isn't, it's a detail |
| Detail | A product line that doesn't count toward the subtotal. It costs 0.00, such as "NO: Cheese" or a free coffee, or it was taken off the bill, such as a steak at -14.99 that the subtotal doesn't include. It's saved with the receipt so nothing is lost, but it isn't an item and isn't scored |
| Merchant | The store or restaurant named on the receipt. The bank may show a different name for the same place |
| Subtotal | The amount printed for all items, before tax and tip. The items should add up to it |
| Discount | Money taken off. Before the subtotal, it's an item with a negative price, and the product keeps its full price. After the subtotal, it isn't an item and is taken off the total |
| Tax | The tax amount printed on the receipt. It isn't an item |
| Tip | Extra money the customer chose to add for service. It isn't an item, and it may be handwritten. Printed tip suggestions aren't tips |
| Fee | Money added after the subtotal that isn't tax or a tip, such as 0.32 for paying by card. It isn't an item |
| Total | What the purchase cost in the end: subtotal, minus any discounts after it, plus tax, tip and fees. It isn't the cash handed over. On a split bill, it's only what the user's card paid, because that's the amount the bank shows |
| Split bill | One receipt paid with more than one card. Its items add up to more than the total |
| Refund | Money the merchant gives back for an earlier purchase. A coupon isn't a refund |
| Match | The link between one receipt and the one bank transaction that paid for it |
| Correction | A change the user makes to something the scanner read. Finapse keeps both answers |
| Duplicate | The exact same image file, or a receipt with the same merchant, date, total and time. If either has no time, the other three are enough. It's a guess, so Finapse always asks |
| Answer key | The right answers for one receipt, checked by a person |
| Scan | What the AI said about one photo |
| Practice receipts | The 10 public ones. The prompt may be changed by looking at them |
| Test receipts | Ryan's own. They give the real score, and nobody changes the prompt by looking at them |

## Rules the scanner must follow now

| Rule | Given | When | Then |
|---|---|---|---|
| R1 | A receipt with a printed subtotal of 14.35 | The scanned items add up to 13.35 | It's marked "needs review" |
| R5 | A blurry photo where the total, 14.92, can be read but not every item | It's scanned | What could be read is returned, marked "needs review" |
| R8 | A photo with no total that can be read, such as a photo of a dog | It's scanned | It's rejected, and the reason says a new photo is needed |
| R15 | A receipt with "Pesto Chicken 6.00" and "NO: Cheese 0.00" | It's scanned | Only the chicken is an item. The cheese line is saved as a detail |
| R16 | A subtotal of 17.40, then a discount of 0.87, tax of 1.49 and a total of 18.02 | It's scanned | The 0.87 is a discount after the subtotal, and the total is 18.02 |
| R17 | No printed subtotal, and a total of 1.48 | The scanned items, tax and tip add up to 1.38 | It's marked "needs review" |

## Rules for how a scan is scored

| Rule | Given | The AI says | Result |
|---|---|---|---|
| S1 | `GV WHL MLK 1GAL 3.49`, accepted name "whole milk" | Whole milk, 3.49 | Right |
| S2 | The same line | Milk, 3.49 | Right. Less detail is fine |
| S3 | The same line | Whole milk, 3.48 | The name is right and the price is wrong |
| S4 | The same line | Almond milk, 3.49 | Wrong. It's a different product |
| S5 | "Large navel orange" | Large | Wrong. It doesn't say what the item is |
| S6 | Milk, bananas, eggs, bread | Milk, bananas, eggs, butter | Recall 3 of 4, precision 3 of 4 |
| S7 | Milk, bananas, eggs, bread | Milk, bananas, eggs | Recall 3 of 4, precision 3 of 3 |
| S8 | 5 real items | 6 items, 4 of them real | Recall 4 of 5, precision 4 of 6 |
| S9 | Every item right | The total is wrong | The receipt fails |
| S10 | Any receipt | The call crashed, so there's no scan | Counted as "failed", apart from the scores, and always shown |
| S11 | One margarita on the receipt | The same margarita, listed twice | The first is right and the second is made up. If the receipt really has two, both are right. Each key item is used once |
| S12 | The Publix photo, which has no total | A rejected scan | The receipt passes. Anything else fails |

S11, S12 and how a merchant name is compared are proposals, and may change.

**A receipt passes** only when the merchant, date, total, every item name and every item price are right, and nothing is missed or made up.

## Rules for later, don't build yet

| Rule | Given | When | Then |
|---|---|---|---|
| R2 | A receipt total of 40.00, and a bank transaction of 48.00 at the same restaurant on the same day | Finapse looks for a match | It doesn't link them. It shows the 48.00 transaction and asks |
| R3 | Exactly one bank transaction with the same amount, no receipt yet, within 3 days, and the same merchant name. Capitals, punctuation and store numbers don't count as differences | Finapse looks for a match | It links them without asking |
| R4 | A saved Fresh Mart receipt for 14.92 | The user uploads a duplicate | Finapse shows the saved one. The user can replace it, add the new one as well, or close the message, which changes nothing |
| R6 | A receipt linked to a pending 5.25 transaction | The bank replaces it with a posted one | The receipt is linked to the posted one |
| R7 | A receipt that belongs to user A | User B opens its web address | User B sees "not found", the same as for one that doesn't exist |
| R9 | A receipt linked to a pending transaction that the bank removes | The bank doesn't say what replaced it | The receipt stays, and Finapse looks for a match again |
| R10 | Two bank transactions of 5.25 within 3 days, with no receipt yet | Finapse looks for a match | It shows both and asks |
| R11 | No bank transaction fits | Finapse looks for a match | The receipt is saved without a match, and Finapse looks again after each bank sync |
| R12 | A linked receipt with milk corrected from 2.49 to 3.49 | The user replaces it with a new photo | Nothing changes until the new scan is confirmed, so a bad photo can't ruin a good receipt. Then the link stays, the items come from the new scan, and the old correction isn't applied |
| R13 | A saved receipt with its photo | The user deletes the receipt | The photo is deleted too. Until then, the user can open it |
| R14 | The amount and date fit, but the receipt says "Blue Bottle Coffee" and the bank says "SQ *BLUE BOTTLE" | Finapse looks for a match | It shows the transaction and asks |
| R18 | A bill of 43.00, and the user's card paid 21.50 of it | The user checks the scan | They type 21.50 as the total. All the items are kept, it's marked "needs review" because they don't add up to 21.50, and the user can still confirm it |
| R19 | A scan where all the numbers add up | The scan finishes | It waits for the user to check it. It isn't matched and its items aren't counted until they confirm it |
| R20 | A subtotal of 10.00, tax of 0.80, a fee of 0.32 and a total of 11.12 | The user enters the fee | It isn't marked "needs review" |
| R21 | The worker stops, or the AI call fails | The scan is tried again | There are at most 3 tries, then it's marked failed and the user can try again. There's never a second receipt |
| R22 | A receipt where the user set the currency to EUR | Finapse looks for a match | It doesn't look. The receipt is saved without one |

## Out of scope

- A match score with a threshold
- Linking a coupon to the product it applies to
- Remembering that a bank name and a store are the same after the user confirms it once
- Training or fine-tuning a model. Only the prompt changes
- Converting currencies, and tax that's already included in the price (VAT)
