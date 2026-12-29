import { requireAuth } from "../../middleware/requireAuth";
import { Router } from 'express';
import {
  createTransactionHandler,
  deleteTransactionHandler,
  getTransactionByIdHandler,
  getTransactionCategoriesHandler,
  getTransactionHandler,
  getSpendingTrendsHandler,
  getTransactionSummaryHandler,
  updateTransactionHandler,
} from './transaction.controller';

const router = Router();

router.get("/", requireAuth, getTransactionHandler)
router.post("/", requireAuth, createTransactionHandler)
router.get("/summary", requireAuth, getTransactionSummaryHandler)
router.get("/trends", requireAuth, getSpendingTrendsHandler)
router.get("/categories", requireAuth, getTransactionCategoriesHandler)
router.get("/:id", requireAuth, getTransactionByIdHandler)
router.patch("/:id", requireAuth, updateTransactionHandler)
router.delete("/:id", requireAuth, deleteTransactionHandler)


export default router;