import "server-only";

/**
 * Discord order alerts. Off unless the bot token, public key and channel are set, so the shop
 * works exactly the same without them. See README "Discord".
 */
export function discordConfig() {
  return {
    token: process.env.DISCORD_BOT_TOKEN?.trim() ?? "",
    publicKey: process.env.DISCORD_PUBLIC_KEY?.trim() ?? "",
    channelId: process.env.DISCORD_ORDERS_CHANNEL_ID?.trim() ?? "",
    /** Discord user ids allowed to press the order buttons. */
    adminIds: (process.env.DISCORD_ADMIN_USER_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => /^\d{5,25}$/.test(id)),
  };
}

/** Can the shop post order cards? */
export function discordEnabled() {
  const { token, channelId } = discordConfig();
  return Boolean(token && channelId);
}
