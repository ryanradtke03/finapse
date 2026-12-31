-- CreateEnum
CREATE TYPE "SyncJobStatus" AS ENUM ('WAITING', 'RUNNING', 'DONE', 'FAILED');

-- CreateTable
CREATE TABLE "sync_jobs" (
    "id" TEXT NOT NULL,
    "plaid_item_id" TEXT NOT NULL,
    "status" "SyncJobStatus" NOT NULL DEFAULT 'WAITING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "run_after" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_by" TEXT,
    "locked_until" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sync_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sync_jobs_status_run_after_idx" ON "sync_jobs"("status", "run_after");

-- CreateIndex
CREATE INDEX "sync_jobs_status_locked_until_idx" ON "sync_jobs"("status", "locked_until");

-- CreateIndex
CREATE UNIQUE INDEX "one_waiting_job_per_bank" ON "sync_jobs"("plaid_item_id") WHERE (status = 'WAITING'::"SyncJobStatus");

-- AddForeignKey
ALTER TABLE "sync_jobs" ADD CONSTRAINT "sync_jobs_plaid_item_id_fkey" FOREIGN KEY ("plaid_item_id") REFERENCES "plaid_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
