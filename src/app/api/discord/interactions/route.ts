import { after } from "next/server";
import { logAdmin } from "@/lib/audit.server";
import { discordConfig } from "@/lib/discord/config";
import { cardForOrder } from "@/lib/discord/notify.server";
import { parseAction } from "@/lib/discord/order-card";
import { verifyDiscordRequest } from "@/lib/discord/verify";
import { describeOrderChange, getOrder, updateOrderAdmin } from "@/lib/orders.server";
import { orderProgress } from "@/lib/order-model";

// Discord interaction and response types (https://discord.com/developers/docs/interactions/receiving-and-responding).
const PING = 1;
const COMPONENT = 3;
const PONG = { type: 1 };
const DEFER_UPDATE = { type: 6 };
const ephemeral = (content: string) => Response.json({ type: 4, data: { content, flags: 64 } });

type Interaction = {
  type: number;
  application_id: string;
  token: string;
  data?: { custom_id?: string };
  member?: { user?: { id: string; username?: string } };
  user?: { id: string; username?: string };
};

/** Talk back to Discord about this button press (no bot token needed: the interaction token is enough). */
async function webhook(interaction: Interaction, method: "PATCH" | "POST", path: string, body: unknown) {
  const response = await fetch(`https://discord.com/api/v10/webhooks/${interaction.application_id}/${interaction.token}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`Discord webhook ${response.status} ${(await response.text().catch(() => "")).slice(0, 200)}`);
}

/**
 * The Discord bot's endpoint: Discord calls it when someone presses a button on an order card.
 * The Ed25519 signature is the only way in, so the browser origin / rate-limit guards don't apply here.
 */
export async function POST(request: Request) {
  const { publicKey, adminIds } = discordConfig();
  if (!publicKey) return new Response("Discord is not set up.", { status: 404 });

  // The signature covers the exact bytes, so read the raw text before parsing it.
  const raw = await request.text();
  const signature = request.headers.get("x-signature-ed25519") ?? "";
  const timestamp = request.headers.get("x-signature-timestamp") ?? "";
  if (raw.length > 64_000 || !verifyDiscordRequest(publicKey, signature, timestamp, raw)) {
    return new Response("Bad request signature.", { status: 401 });
  }

  let interaction: Interaction;
  try {
    interaction = JSON.parse(raw) as Interaction;
  } catch {
    return new Response("Bad JSON.", { status: 400 });
  }
  if (interaction.type === PING) return Response.json(PONG);
  if (interaction.type !== COMPONENT) return ephemeral("This bot only has order buttons.");

  const user = interaction.member?.user ?? interaction.user;
  if (!user || !adminIds.includes(user.id)) return ephemeral("Only the shop admin can change orders.");

  const action = parseAction(interaction.data?.custom_id ?? "");
  if (!action) return ephemeral("Unknown button.");

  // Answer within Discord's 3 seconds ("working on it"), then do the work and redraw the card.
  after(async () => {
    try {
      const current = await getOrder(action.orderId);
      if (!current) {
        await webhook(interaction, "POST", "", { content: `Order ${action.orderId} no longer exists.`, flags: 64 });
        return;
      }
      // Only move forward (an old card's button must not undo a later step), and only settle a payment still waiting.
      const change =
        "status" in action
          ? action.status > orderProgress(current) ? { status: action.status } : null
          : current.paymentStatus === "pending" && (current.payment === "bkash" || current.payment === "nagad") ? { paymentStatus: action.paymentStatus } : null;
      if (change) {
        const before = await updateOrderAdmin(action.orderId, change);
        if (before) {
          const actor = { uid: `discord:${user.id}`, email: `discord:${user.username ?? user.id}` };
          await logAdmin(request, actor, "order.update", action.orderId, `${describeOrderChange(before, change)} (Discord)`);
        }
      }
      const card = await cardForOrder(action.orderId);
      if (card) await webhook(interaction, "PATCH", "/messages/@original", card);
    } catch (error) {
      console.error("[discord] button", action, error);
      await webhook(interaction, "POST", "", { content: "That didn't work — please try again or use the admin panel.", flags: 64 }).catch(() => {});
    }
  });
  return Response.json(DEFER_UPDATE);
}
