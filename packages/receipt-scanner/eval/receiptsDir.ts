import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function receiptsDir(): string {
  const dir = process.env.RECEIPTS_DIR;
  if (!dir) throw new Error("Set RECEIPTS_DIR to your receipts folder");

  // The repo is public, so receipts must never be inside it.
  const repo = fileURLToPath(new URL("../../..", import.meta.url));
  if (!relative(repo, resolve(dir)).startsWith("..")) {
    throw new Error("RECEIPTS_DIR is inside the repo. Move your receipts out");
  }
  return dir;
}
