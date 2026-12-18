// Set up and check the Telegram order bot. Reads TELEGRAM_* from .env.local (or the environment).
//
//   node scripts/telegram-setup.mjs            check the token, show the webhook, send a test message to TELEGRAM_CHAT_ID
//   node scripts/telegram-setup.mjs chats      list chats that wrote to the bot (only works while no webhook is set)
//   node scripts/telegram-setup.mjs webhook    point the bot at https://phoolghor.store/api/telegram/webhook (or pass another https URL)
//   node scripts/telegram-setup.mjs secret     print a new random TELEGRAM_WEBHOOK_SECRET
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

const env = { ...process.env };
try {
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (match && !env[match[1]]) env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch {
  // No .env.local: use the environment only.
}

const [command = "check", arg] = process.argv.slice(2);
if (command === "secret") {
  console.log(randomBytes(32).toString("hex"));
  process.exit(0);
}

const token = env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("Set TELEGRAM_BOT_TOKEN first (the token @BotFather gave you).");
  process.exit(1);
}

async function call(method, body = {}) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const reply = await response.json().catch(() => ({ ok: false, description: `HTTP ${response.status}` }));
  if (!reply.ok) throw new Error(`${method}: ${reply.error_code ?? response.status} ${reply.description ?? ""}`);
  return reply.result;
}

try {
  const me = await call("getMe");
  console.log(`Bot: @${me.username} (${me.first_name})`);

  if (command === "chats") {
    const updates = await call("getUpdates", { limit: 100 });
    const chats = new Map();
    for (const update of updates) {
      const chat = update.message?.chat ?? update.callback_query?.message?.chat;
      const from = update.message?.from ?? update.callback_query?.from;
      if (chat) chats.set(chat.id, `${chat.type} ${chat.title ?? [chat.first_name, chat.last_name].filter(Boolean).join(" ")}${from ? ` (from user ${from.id})` : ""}`);
    }
    if (!chats.size) console.log("No chats yet: open the bot in Telegram and press Start (or add it to a group and write there), then run this again.");
    for (const [id, label] of chats) console.log(`  ${id}  ${label}`);
  } else if (command === "webhook") {
    const secret = env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret || !/^[A-Za-z0-9_-]{16,256}$/.test(secret)) throw new Error("Set TELEGRAM_WEBHOOK_SECRET first (16-256 letters/digits; `node scripts/telegram-setup.mjs secret` makes one).");
    const url = arg ?? "https://phoolghor.store/api/telegram/webhook";
    if (!url.startsWith("https://")) throw new Error("Telegram only calls https URLs.");
    await call("setWebhook", { url, secret_token: secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
    console.log(`Webhook set to ${url}`);
  } else {
    const hook = await call("getWebhookInfo");
    console.log(`Webhook: ${hook.url || "(not set)"}${hook.last_error_message ? ` — last error: ${hook.last_error_message}` : ""}`);
    if (env.TELEGRAM_CHAT_ID) {
      await call("sendMessage", { chat_id: env.TELEGRAM_CHAT_ID, text: "🌸 Phool Ghor bot is connected. New orders will appear here." });
      console.log(`Test message sent to chat ${env.TELEGRAM_CHAT_ID}.`);
    } else {
      console.log("TELEGRAM_CHAT_ID is not set, so no test message was sent.");
    }
  }
} catch (error) {
  console.error(String(error.message ?? error));
  console.error("401 = wrong token · 400 chat not found = press Start in the bot first, or wrong TELEGRAM_CHAT_ID");
  process.exit(1);
}
