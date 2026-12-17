// Check the Discord setup without placing an order: posts a test message to the orders channel.
// Usage: node scripts/discord-test-post.mjs   (reads DISCORD_BOT_TOKEN and DISCORD_ORDERS_CHANNEL_ID from .env.local or the environment)
import { readFileSync } from "node:fs";

const env = { ...process.env };
try {
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match && !env[match[1]]) env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch {
  // No .env.local: use the environment only.
}

const token = env.DISCORD_BOT_TOKEN;
const channel = env.DISCORD_ORDERS_CHANNEL_ID;
if (!token || !channel) {
  console.error("Set DISCORD_BOT_TOKEN and DISCORD_ORDERS_CHANNEL_ID first.");
  process.exit(1);
}

const response = await fetch(`https://discord.com/api/v10/channels/${channel}/messages`, {
  method: "POST",
  headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    embeds: [{ title: "🌸 Phool Ghor bot is connected", description: "New orders will appear in this channel.", color: 0xb63c58, timestamp: new Date().toISOString() }],
    allowed_mentions: { parse: [] },
  }),
});
if (response.ok) {
  console.log("Posted. Check the channel.");
} else {
  console.error(`Discord answered ${response.status}: ${await response.text()}`);
  console.error("401 = wrong token · 403 = the bot can't see or post in that channel · 404 = wrong channel id");
  process.exit(1);
}
