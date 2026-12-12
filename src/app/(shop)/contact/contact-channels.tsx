"use client";

import { ChatIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { useShopData } from "@/lib/shop-data";

export default function ContactChannels() {
  const { contact } = useShopData().content;
  const channels = [
    { icon: PhoneIcon, label: "Call", value: contact.phone },
    { icon: ChatIcon, label: "WhatsApp", value: contact.whatsapp },
    { icon: MailIcon, label: "Email", value: contact.email },
    { icon: PinIcon, label: "Studio", value: contact.address && `${contact.address} (pick-up by appointment)` },
    { icon: ClockIcon, label: "Hours", value: contact.hours },
  ].filter((channel) => channel.value);
  return (
    <ul className="space-y-6">
      {channels.map(({ icon: Icon, label, value }) => (
        <li key={label} className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-rose-ink">
            <Icon size={20} />
          </span>
          <span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-subtle">{label}</span>
            <span className="mt-0.5 block text-sm font-semibold text-ink">{value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
