// Scans photos and saves each answer. THIS COSTS MONEY.
// npm run scan -w packages/receipt-scanner -- <run name> --max-usd 0.05 [photo names]
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { PROMPT } from "../src/prompt";
import { scanReceipt } from "../src/scanReceipt";
import { mostPerScan } from "./cost";
import { receiptsDir } from "./receiptsDir";
import { hasAnswer, scanPhotos } from "./scanPhotos";

const dollars = (usd: number) => `$${usd.toFixed(4)}`;

// Photo names without the ending, such as "04-target" -> "04-target.jpeg"
function findPhotos(dir: string, wanted: string[]): Map<string, string> {
  const photos = new Map(
    readdirSync(dir)
      .filter((file) => /\.jpe?g$/i.test(file))
      .sort()
      .map((file) => [parse(file).name, join(dir, file)]),
  );
  if (wanted.length === 0) return photos;
  return new Map(
    wanted.map((name) => {
      const path = photos.get(name);
      if (!path) throw new Error(`There's no JPEG photo called "${name}"`);
      return [name, path];
    }),
  );
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "max-usd": { type: "string" },
      model: { type: "string", default: "claude-haiku-5-5" },
    },
  });
  const [run, ...wanted] = positionals;
  const model = values.model;
  const maxUsd = Number(values["max-usd"]);
  if (!run) throw new Error("Name this run, such as: scan v1 --max-usd 0.05");
  if (!(maxUsd > 0)) throw new Error("Set a limit, such as: --max-usd 0.05");
  if (!PROMPT.text) throw new Error("Write the prompt in src/prompt.ts first");
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Put ANTHROPIC_API_KEY in packages/receipt-scanner/.env");
  }

  const dir = receiptsDir();
  const photos = findPhotos(join(dir, "photos"), wanted);
  const scanPath = (name: string) => join(dir, "scans", run, `${name}.json`);

  // An answer you paid for is never replaced. Use a new run name to scan it again.
  const names = [...photos.keys()].filter((name) => !hasAnswer(scanPath(name)));
  const most = mostPerScan(model, PROMPT.text);
  console.log(
    `${names.length} photos to scan, ${photos.size - names.length} already in ${run}`,
  );
  if (names.length === 0) return;
  console.log(`Model ${model}, prompt ${PROMPT.version}`);
  console.log(
    `At most ${dollars(most)} each, ${dollars(Math.min(most * names.length, maxUsd))} in all`,
  );

  const input = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await input.question("Type yes to start: ");
  input.close();
  if (answer.trim().toLowerCase() !== "yes") return console.log("Stopped");

  mkdirSync(join(dir, "scans", run), { recursive: true });
  const client = new Anthropic();
  const { spent, notScanned } = await scanPhotos(names, {
    maxUsd,
    mostPerScan: most,
    scan: (name) =>
      scanReceipt(readFileSync(photos.get(name)!), {
        client,
        model,
        prompt: PROMPT,
      }),
    save: (name, file) => {
      writeFileSync(scanPath(name), JSON.stringify({ run, ...file }, null, 2));
      const why = file.outcome === "failed" ? `: ${file.error}` : "";
      console.log(`${name}  ${file.outcome}${why}  ${dollars(file.costUsd)}`);
    },
  });
  console.log(`Spent about ${dollars(spent)}`);
  if (notScanned.length > 0) {
    console.log(
      `Not scanned, to stay under the limit: ${notScanned.join(", ")}`,
    );
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
