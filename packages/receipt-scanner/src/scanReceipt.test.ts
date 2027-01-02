import Anthropic from "@anthropic-ai/sdk";
import { expect, test } from "vitest";
import type { Receipt } from "./receipt";
import { scanReceipt } from "./scanReceipt";

const receipt: Receipt = {
  merchant: "Corner Cafe",
  date: "2026-12-30",
  items: [
    {
      printed: "2 PESTO CHKN",
      name: "Pesto Chicken",
      quantity: 2,
      price: "6.00",
    },
  ],
  details: [{ printed: "NO: Cheese", price: "0.00" }],
  subtotal: "6.00",
  discountsAfterSubtotal: [],
  tax: "0.50",
  tip: null,
  total: "6.50",
};

// Runs a scan with a made-up reply. The fake fetch takes the place of the
// network, so nothing reaches the real API and it's free.
async function scan(reply: object, status = 200) {
  const requests: { model: string; messages: { content: unknown }[] }[] = [];
  const client = new Anthropic({
    apiKey: "made-up",
    fetch: async (_url, init) => {
      requests.push(JSON.parse(String(init?.body)));
      return Response.json(reply, { status });
    },
  });
  const result = await scanReceipt(Buffer.from("photo"), {
    client,
    model: "claude-haiku-5-5",
    prompt: { version: "v1", text: "Read this receipt" },
  });
  return { result, requests };
}

const answer = (text: string, stop_reason = "end_turn") => ({
  type: "message",
  role: "assistant",
  content: [
    { type: "thinking", thinking: "", signature: "x" },
    { type: "text", text },
  ],
  stop_reason,
  usage: { input_tokens: 2000, output_tokens: 300 },
});

test("R15: only the chicken is an item, and the cheese is saved as a detail", async () => {
  const { result } = await scan(answer(JSON.stringify(receipt)));
  expect(result).toEqual({
    model: "claude-haiku-5-5",
    promptVersion: "v1",
    rawAnswer: JSON.stringify(receipt),
    tokens: { input: 2000, output: 300 },
    outcome: "scanned",
    receipt,
    needsReview: false,
  });
});

test("sends the photo first, then the prompt", async () => {
  const { requests } = await scan(answer(JSON.stringify(receipt)));
  expect(requests[0].messages[0].content).toEqual([
    {
      type: "image",
      source: {
        type: "base64",
        media_type: "image/jpeg",
        data: Buffer.from("photo").toString("base64"),
      },
    },
    { type: "text", text: "Read this receipt" },
  ]);
});

test("R8: a photo with no total is rejected", async () => {
  const dog = { ...receipt, items: [], details: [], total: null };
  const { result } = await scan(answer(JSON.stringify(dog)));
  expect(result.outcome).toBe("rejected");
});

// The answer is complete in both, so only the stop reason gives it away.
test.each(["max_tokens", "refusal"])(
  "an answer that stopped with %s is failed, and its cost is kept",
  async (reason) => {
    const { result } = await scan(answer(JSON.stringify(receipt), reason));
    expect(result).toMatchObject({
      outcome: "failed",
      error: `The AI stopped early: ${reason}`,
      tokens: { input: 2000, output: 300 },
    });
  },
);

test.each(["", "Sorry, I can't", '{"merchant":"Corner Cafe"}'])(
  "an answer that isn't a receipt is failed: %j",
  async (text) => {
    const { result } = await scan(answer(text));
    expect(result).toMatchObject({ outcome: "failed", rawAnswer: text });
  },
);

test("when the API is down, it's failed after one call, not three", async () => {
  const { result, requests } = await scan({ error: { message: "busy" } }, 529);
  expect(result).toMatchObject({ outcome: "failed", tokens: null });
  expect(requests).toHaveLength(1);
});
