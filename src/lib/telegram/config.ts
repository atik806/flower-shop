import "server-only";

/**
 * Telegram order alerts. Off unless the bot token and chat are set, so the shop works exactly the
 * same without them. See README "Telegram order alerts".
 */
export function telegramConfig() {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "",
    /** Where order messages go: your private chat with the bot (your user id) or a private group (negative id). */
    chatId: /^-?\d{1,20}$/.test(process.env.TELEGRAM_CHAT_ID?.trim() ?? "") ? process.env.TELEGRAM_CHAT_ID!.trim() : "",
    /** Telegram user ids allowed to press the order buttons. */
    adminIds: (process.env.TELEGRAM_ADMIN_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => /^\d{1,20}$/.test(id)),
    /** Shared secret Telegram sends with every webhook call (set with scripts/telegram-setup.mjs webhook). */
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "",
    /** Only for tests: a stand-in for https://api.telegram.org. */
    apiUrl: (process.env.TELEGRAM_API_URL?.trim() || "https://api.telegram.org").replace(/\/$/, ""),
  };
}

/** Can the shop post order messages? */
export function telegramEnabled() {
  const { token, chatId } = telegramConfig();
  return Boolean(token && chatId);
}
