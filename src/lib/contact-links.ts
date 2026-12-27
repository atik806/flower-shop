import { normalizeBdPhone } from "@/lib/delivery";

/** Digits with the country code (01302… → 8801302…), as tel: and wa.me links need for customers abroad. */
function internationalDigits(value: string) {
  const mobile = normalizeBdPhone(value);
  return mobile ? `88${mobile}` : value.replace(/\D/g, "");
}

export function phoneLink(phone: string) {
  // Local numbers that aren't mobiles (09612…) are dialled exactly as written.
  const international = Boolean(normalizeBdPhone(phone)) || phone.trim().startsWith("+");
  return `tel:${international ? "+" : ""}${internationalDigits(phone)}`;
}

/** Opens a WhatsApp chat, with `text` already typed in for the customer to send. */
export const whatsappLink = (number: string, text?: string) => `https://wa.me/${internationalDigits(number)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const emailLink = (email: string) => `mailto:${email.trim()}`;
