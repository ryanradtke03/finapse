import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { decideOutcome, type Outcome } from "./decideOutcome";
import { type Receipt, ReceiptSchema } from "./receipt";

// The longest answer the AI may write, thinking included. It also limits what
// one scan can cost.
export const MAX_TOKENS = 16_000;

export type ScanResult = {
  model: string;
  promptVersion: string;
  rawAnswer: string | null;
  tokens: { input: number; output: number } | null; // null if no answer came back
} & (Outcome | { outcome: "failed"; error: string });

type Options = {
  client: Anthropic;
  model: string;
  prompt: { version: string; text: string };
};

// Sends one photo to Claude. Every problem with the answer comes back as
// "failed", so one bad photo doesn't stop the others.
export async function scanReceipt(
  jpeg: Buffer,
  { client, model, prompt }: Options,
): Promise<ScanResult> {
  const format = zodOutputFormat(ReceiptSchema);
  const about = { model, promptVersion: prompt.version };

  let message: Anthropic.Message;
  try {
    message = await client.messages.create(
      {
        model,
        max_tokens: MAX_TOKENS,
        output_config: { format },
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: "image/jpeg",
                  data: jpeg.toString("base64"),
                },
              },
              { type: "text", text: prompt.text },
            ],
          },
        ],
      },
      { maxRetries: 0 }, // a retry costs money, so one scan is one call
    );
  } catch (error) {
    if (!(error instanceof Anthropic.APIError)) throw error;
    return {
      ...about,
      rawAnswer: null,
      tokens: null,
      outcome: "failed",
      error: error.message,
    };
  }

  const answer = message.content.find((block) => block.type === "text");
  const rawAnswer = answer?.text ?? null;
  const { input_tokens: input, output_tokens: output } = message.usage;
  const saved = { ...about, rawAnswer, tokens: { input, output } };

  // Any other reason means it was cut off or refused, so don't trust the answer.
  if (message.stop_reason !== "end_turn") {
    const error = `The AI stopped early: ${message.stop_reason}`;
    return { ...saved, outcome: "failed", error };
  }

  let receipt: Receipt;
  try {
    receipt = format.parse(rawAnswer ?? "");
  } catch {
    const error = "The answer doesn't have the shape of a receipt";
    return { ...saved, outcome: "failed", error };
  }
  return { ...saved, ...decideOutcome(receipt) };
}
