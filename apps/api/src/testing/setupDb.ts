import "../config/env";
import { afterAll, beforeEach, vi } from "vitest";
import { prisma } from "../db/prisma";
import { assertFaultsEnvironment } from "../lib/faultsGuard";

// These tests empty the queue and delete users, so never let them near a real
// database.
assertFaultsEnvironment();

beforeEach(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  await prisma.syncJob.deleteMany();
  await prisma.user.deleteMany({ where: { email: { endsWith: TEST_DOMAIN } } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: TEST_DOMAIN } } });
  await prisma.$disconnect();
});

export const TEST_DOMAIN = "@db-test.invalid";
