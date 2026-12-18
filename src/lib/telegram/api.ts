import "server-only";
import { telegramConfig } from "@/lib/telegram/config";

export class TelegramError extends Error {
  constructor(message: string, readonly code: number) {
    super(message);
  }
}

type Reply<T> = { ok: boolean; result?: T; description?: string; error_code?: number; parameters?: { retry_after?: number } };

/** Call a Bot API method, with one retry when Telegram says "slow down" (429). */
export async function telegram<T = unknown>(method: string, body: Record<string, unknown>): Promise<T> {
  const { token, apiUrl } = telegramConfig();
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${apiUrl}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8_000),
    });
    const reply = (await response.json().catch(() => ({ ok: false, description: `HTTP ${response.status}` }))) as Reply<T>;
    if (reply.ok) return reply.result as T;
    const code = reply.error_code ?? response.status;
    if (code === 429 && attempt === 0) {
      const wait = Math.min(Math.max(reply.parameters?.retry_after ?? 1, 0.2), 5);
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      continue;
    }
    // Never echo the URL: it contains the bot token.
    throw new TelegramError(`Telegram ${method}: ${code} ${String(reply.description ?? "").slice(0, 200)}`, code);
  }
}

/** Telegram refuses an edit that changes nothing; that is fine for us. */
export const isNotModified = (error: unknown) => error instanceof TelegramError && /message is not modified/i.test(error.message);
