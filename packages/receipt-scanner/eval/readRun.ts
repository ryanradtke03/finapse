import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { toCents } from "../src/toCents";
import type { Entry } from "./report";

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

function readKey(path: string): Entry["key"] {
  const key: Entry["key"] = readJson(path);
  if ("expected" in key) return key;

  // Without this, a typo in a price only shows up when the AI finds that item.
  for (const price of [key.total, ...key.items.map((item) => item.price)]) {
    if (toCents(price) === null) {
      throw new Error(`${path} has a bad price: "${price}"`);
    }
  }
  return key;
}

// Puts each answer key next to its scan, if this run has one.
export function readRun(receiptsDir: string, run: string): Entry[] {
  const scansDir = join(receiptsDir, "scans", run);
  if (!existsSync(scansDir)) throw new Error(`There's no run at ${scansDir}`);

  const isJson = (file: string) => file.endsWith(".json");
  const keyFiles = readdirSync(join(receiptsDir, "key")).filter(isJson).sort();
  const noKey = readdirSync(scansDir)
    .filter(isJson)
    .filter((file) => !keyFiles.includes(file));
  if (noKey.length > 0) {
    throw new Error(`These scans have no answer key: ${noKey.join(", ")}`);
  }

  return keyFiles.map((file) => {
    const scanPath = join(scansDir, file);
    return {
      name: file.replace(/\.json$/, ""),
      key: readKey(join(receiptsDir, "key", file)),
      scan: existsSync(scanPath) ? readJson(scanPath) : null,
    };
  });
}
