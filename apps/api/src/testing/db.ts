import { randomUUID } from "node:crypto";
import { prisma } from "../db/prisma";
import { encrypt } from "../lib/encryption";
import { TEST_DOMAIN } from "./setupDb";

export function createUser() {
  return prisma.user.create({
    data: {
      fullName: "Test User",
      email: `${randomUUID()}${TEST_DOMAIN}`,
      passwordHash: "x",
      emailVerified: true,
    },
  });
}

export async function createBank() {
  const user = await createUser();
  return prisma.plaidItem.create({
    data: {
      userId: user.id,
      accessToken: encrypt("access-token"),
      itemId: randomUUID(),
      institutionName: "Test Bank",
    },
  });
}

export function getJobs(plaidItemId: string) {
  return prisma.syncJob.findMany({
    where: { plaidItemId },
    orderBy: { createdAt: "asc" },
  });
}

/** Make a running job look like its worker stopped renewing it. */
export function expireJob(jobId: string) {
  return prisma.$executeRaw`
    UPDATE sync_jobs SET locked_until = now() - interval '1 second'
    WHERE id = ${jobId}
  `;
}

/** Run `work` while the database refuses to save new jobs. */
export async function withFailingJobInserts<T>(
  work: () => Promise<T>,
): Promise<T> {
  await prisma.$executeRaw`
    CREATE OR REPLACE FUNCTION refuse_job() RETURNS trigger LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'refused by a test'; END $$
  `;
  await prisma.$executeRaw`
    CREATE OR REPLACE TRIGGER refuse_job BEFORE INSERT ON sync_jobs
    FOR EACH ROW EXECUTE FUNCTION refuse_job()
  `;
  try {
    return await work();
  } finally {
    await prisma.$executeRaw`DROP FUNCTION refuse_job CASCADE`;
  }
}
