import "server-only";
import { discordConfig } from "@/lib/discord/config";
import type { DiscordMessage } from "@/lib/discord/order-card";

const API = "https://discord.com/api/v10";

/** One Discord REST call, with a single retry when Discord says "slow down" (429). */
async function call(method: "POST" | "PATCH", path: string, body: unknown): Promise<{ id?: string }> {
  const { token } = discordConfig();
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json", "User-Agent": "DiscordBot (https://phoolghor.store, 1)" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5_000),
    });
    if (response.status === 429 && attempt === 0) {
      const wait = Number(((await response.json().catch(() => ({}))) as { retry_after?: number }).retry_after ?? 1);
      await new Promise((resolve) => setTimeout(resolve, Math.min(Math.max(wait, 0.2), 5) * 1000));
      continue;
    }
    if (!response.ok) throw new Error(`Discord ${method} ${path} → ${response.status} ${(await response.text().catch(() => "")).slice(0, 300)}`);
    return (await response.json().catch(() => ({}))) as { id?: string };
  }
}

/** Post a message to the orders channel; returns its id. */
export async function postMessage(message: DiscordMessage) {
  const { channelId } = discordConfig();
  const result = await call("POST", `/channels/${channelId}/messages`, { ...message, allowed_mentions: { parse: [] } });
  return result.id ?? null;
}

export async function editMessage(channelId: string, messageId: string, message: DiscordMessage) {
  await call("PATCH", `/channels/${channelId}/messages/${messageId}`, message);
}
