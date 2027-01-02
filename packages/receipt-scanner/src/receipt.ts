import { z } from "zod";

// Prices are text. null means it isn't printed or can't be read.
const text = z.string().nullable();

// What the AI must send back for one photo. It's sent along with the photo,
// and it also checks the answer.
export const ReceiptSchema = z.object({
  merchant: text,
  date: text,
  items: z.array(
    z.object({
      printed: z.string(),
      name: z.string(),
      quantity: z.number().nullable(), // null when it isn't printed, never a guess of 1
      price: text, // for the whole line, so 2 muffins at 5.00 is 10.00
    }),
  ),
  details: z.array(z.object({ printed: z.string(), price: text })), // saved, never added up
  subtotal: text,
  discountsAfterSubtotal: z.array(z.string()), // "0.87" means 0.87 was taken off
  tax: text,
  tip: text,
  total: text,
});

export type Receipt = z.infer<typeof ReceiptSchema>;
