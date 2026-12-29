import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { categorySchema } from "../../lib/categories";
import {
  createTransaction,
  deleteTransaction,
  getDistinctCategories,
  getSpendingTrends,
  getTransactionById,
  getTransactionsList,
  getTransactionSummary,
  updateTransaction,
} from "./transaction.service";

// Express parses repeated query keys (?category=a&category=b) into an
// array, but a single occurrence (?category=a) into a plain string —
// normalize both into an array.
function parseArrayParam(value: unknown): string[] | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? (value as string[]) : [value as string];
}

export async function getTransactionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const {
      accountId,
      startDate,
      endDate,
      search,
      category,
      subscriptions,
      limit,
      cursor,
    } = req.query;

    const result = await getTransactionsList({
      userId: req.user!.id,
      accountId: parseArrayParam(accountId),
      startDate: startDate as string | undefined,
      endDate: endDate as string | undefined,
      search: search as string | undefined,
      category: parseArrayParam(category),
      subscriptions: subscriptions === "true",
      limit: limit ? Number(limit) : undefined, // query params arrive as strings
      cursor: cursor as string | undefined,
    });

    return res.status(200).json(result); // { transactions, nextCursor }
  } catch (err) {
    return next(err);
  }
}

export async function getTransactionCategoriesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const categories = await getDistinctCategories(req.user!.id);
    return res.status(200).json({ categories });
  } catch (err) {
    return next(err);
  }
}

// Manual transaction entry (FIN-47). `amount` is signed: positive = expense,
// negative = income (the web form's Expense/Income toggle sets the sign).
const createSchema = z.object({
  accountId: z.string().min(1, "Account is required"),
  amount: z
    .number()
    .refine((n) => Number.isFinite(n), "Amount must be a valid number")
    .refine((n) => n !== 0, "Amount can't be zero"),
  date: z
    .string()
    .refine((s) => !Number.isNaN(Date.parse(s)), "A valid date is required"),
  name: z.string().trim().min(1, "Description is required"),
  category: categorySchema,
  notes: z.string().trim().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

export async function createTransactionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user!.id;

    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      // Surface the first field error so the client shows something useful.
      const message = parsed.error.issues[0]?.message ?? "Invalid request body";
      return next(Object.assign(new Error(message), { status: 400 }));
    }

    const { accountId, amount, date, name, category, notes, tags } = parsed.data;

    const transaction = await createTransaction(userId, {
      accountId,
      amount,
      date,
      name,
      category,
      notes: notes ?? null,
      tags,
    });

    return res.status(201).json({ transaction });
  } catch (err) {
    return next(err);
  }
}

const updateSchema = z
  .object({
    // `category` maps to the user override (userCategory); null clears it.
    category: categorySchema.nullable().optional(),
    notes: z.string().nullable().optional(),
    tags: z.array(z.string()).optional(),
    // When set with a non-null category, also create a merchant rule.
    // "future" stores the rule only; "all" also back-fills existing rows.
    applyToMerchant: z.enum(["future", "all"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "No fields to update",
  });

export async function updateTransactionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        Object.assign(new Error("Invalid request body"), { status: 400 }),
      );
    }

    const { category, notes, tags, applyToMerchant } = parsed.data;

    const transaction = await updateTransaction(userId, id, {
      ...(category !== undefined && { userCategory: category }),
      ...(notes !== undefined && { notes }),
      ...(tags !== undefined && { tags }),
      ...(applyToMerchant !== undefined && { applyToMerchant }),
    });

    return res.status(200).json({ transaction });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTransactionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    await deleteTransaction(userId, id);

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

export async function getTransactionByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const transaction = await getTransactionById(userId, id);

    return res.status(200).json({ transaction });
  } catch (err) {
    return next(err);
  }
}

export async function getTransactionSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user!.id;
    const { startDate, endDate, accountId, category, subscriptions } =
      req.query;

    const params = {
      userId,
      startDate: startDate as string | undefined,
      endDate: endDate as string | undefined,
      accountId: parseArrayParam(accountId),
      category: parseArrayParam(category),
      subscriptions: subscriptions === "true",
    };

    const summary = await getTransactionSummary(params);

    return res.status(200).json({ summary });
  } catch (err) {
    return next(err);
  }
}

const trendsSchema = z.object({ today: z.iso.date() });

export async function getSpendingTrendsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = trendsSchema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        Object.assign(new Error("today must be a date, as YYYY-MM-DD"), {
          status: 400,
        }),
      );
    }

    const trends = await getSpendingTrends({
      userId: req.user!.id,
      today: parsed.data.today,
      accountId: parseArrayParam(req.query.accountId),
    });

    return res.status(200).json({ trends });
  } catch (err) {
    return next(err);
  }
}
