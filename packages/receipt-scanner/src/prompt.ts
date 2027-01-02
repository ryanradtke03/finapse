// What we ask Claude to do with the photo. Changing the text means a new version.
export const PROMPT = {
  version: "v5",
  text: `The photo is of a receipt of a transaction. Look at the receipt and pull the information for each of these from the receipt itself:

- Merchant: the store or restaurant named on the receipt.
- Date: the day of the purchase. It can be printed in any format, but write it like 2026-12-30.
- Items: any line with its own price that counts toward the subtotal. Bag fees and coupons count, and a coupon's price is negative.
- Printed, name and quantity, for each item: printed is the exact text, such as GV WHL MLK. Name is plain words. Spell out short forms, but do not make up or add words that are not on the receipt. If you aren't sure what a short form means, keep it as printed. Quantity is how many were bought, if the receipt says. Keep it out of the name, but keep the size. For example:
  - GV WHL MLK is "whole milk".
  - TIDE is "tide", not "tide detergent".
  - PAP TWL SB is "paper towel SB", because SB isn't clear.
  - 2 MUFFIN is "muffin" with a quantity of 2.
  - SODA 2 LTR is "soda 2 liter" with no quantity, because 2 liters is the size.
- Details: product lines that the subtotal doesn't include. A line that costs 0.00 is always a detail, such as FREE COOKIE 0.00. For a minus line, check the subtotal:
  - BURGER 20.00, DISCOUNT FOR 2 -5.00, subtotal 15.00: the discount is an item, because 20 - 5 = 15.
  - BURGER 20.00, SALAD -8.00, subtotal 20.00: the salad is a detail, because the subtotal is 20 without it.
- Subtotal: the printed amount before tax and tip.
- Discounts after the subtotal: written as a positive number. 0.87 taken off is 0.87.
- Tax and tip: neither is an item. Printed tip suggestions aren't tips.
- Total: what it cost in the end, including the tip, not the cash handed over. If there's a tip, check whether the printed total already has it:
  - Subtotal 10.00, tax 1.00, tip 2.00, total 13.00: the total is 13.00, because the tip is already in it.
  - Subtotal 10.00, tax 1.00, total 11.00, tip 2.00: the total is 13.00, because 11.00 leaves the tip out.

If something can't be read, leave it as null rather than guessing.`,
};
