"use client";

import { ChatIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { emailLink, phoneLink, whatsappLink } from "@/lib/contact-links";
import { useShopData } from "@/lib/shop-data";

export default function ContactChannels() {
  const { contact } = useShopData().content;
  const channels = [
    { icon: PhoneIcon, label: "Call", value: contact.phone, href: phoneLink(contact.phone) },
    { icon: ChatIcon, label: "WhatsApp", value: contact.whatsapp, href: whatsappLink(contact.whatsapp) },
    { icon: MailIcon, label: "Email", value: contact.email, href: emailLink(contact.email) },
    { icon: PinIcon, label: "Studio", value: contact.address && `${contact.address} (pick-up by appointment)` },
    { icon: ClockIcon, label: "Hours", value: contact.hours },
  ].filter((channel) => channel.value);
  return (
    <ul className="space-y-6">
      {channels.map(({ icon: Icon, label, value, href }) => (
        <li key={label} className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-rose-ink">
            <Icon size={20} />
          </span>
          <span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-subtle">{label}</span>
            {href ? (
              <a href={href} {...(label === "WhatsApp" ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="tap mt-0.5 inline-block text-sm font-semibold text-ink underline-offset-4 hover:text-rose-ink hover:underline">{value}</a>
            ) : (
              <span className="mt-0.5 block text-sm font-semibold text-ink">{value}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
