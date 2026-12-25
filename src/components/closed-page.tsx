"use client";

import BrandLogo from "@/components/brand-logo";
import { ChatIcon, ClockIcon, MailIcon, PhoneIcon } from "@/components/icons";
import { emailLink, phoneLink, whatsappLink } from "@/lib/contact-links";
import { useShopData } from "@/lib/shop-data";
import type { ShopClosure } from "@/lib/shop-model";

/** What visitors see on every page while the shop is closed. `preview`: the admin's unsaved words. */
export default function ClosedPage({ preview }: { preview?: ShopClosure }) {
  const data = useShopData();
  const { title, message, reopens } = preview ?? data.closure;
  const { phone, whatsapp, email } = data.content.contact;
  const channels = [
    { icon: PhoneIcon, label: "Call", value: phone, href: phoneLink(phone) },
    { icon: ChatIcon, label: "WhatsApp", value: whatsapp, href: whatsappLink(whatsapp) },
    { icon: MailIcon, label: "Email", value: email, href: emailLink(email) },
  ].filter((channel) => channel.value.trim());
  const Wrapper = preview ? "div" : "main";
  const Heading = preview ? "p" : "h1";
  return (
    <Wrapper id={preview ? undefined : "main"} className={`hero-glow flex flex-1 items-center justify-center px-5 text-center ${preview ? "py-10" : "min-h-screen py-16"}`}>
      <div className="w-full max-w-[520px]">
        <BrandLogo variant="full" sizes="220px" priority={!preview} className={`mx-auto ${preview ? "h-28" : "h-40 sm:h-44"}`} />
        <Heading className={`display-font mt-8 text-balance break-words font-bold text-ink ${preview ? "text-3xl" : "text-4xl sm:text-5xl"}`}>{title}</Heading>
        {message.trim() && <p className="mx-auto mt-4 max-w-[440px] text-balance whitespace-pre-line break-words text-base leading-7 text-muted">{message}</p>}
        {reopens.trim() && (
          <p className="mt-6 inline-flex max-w-full items-center gap-2 rounded-full bg-blush px-5 py-2.5 text-sm font-bold text-rose-ink">
            <ClockIcon size={18} className="shrink-0" />
            <span className="min-w-0 break-words">Opens again: {reopens}</span>
          </p>
        )}
        {channels.length > 0 && (
          <div className="mt-10 border-t border-line pt-6">
            <p className="text-sm text-muted">Already ordered, or have a question?</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-3">
              {channels.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="max-w-full">
                  <a
                    href={href}
                    aria-label={`${label}: ${value}`}
                    {...(label === "WhatsApp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="press inline-flex max-w-full items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-rose-ink hover:text-rose-ink"
                  >
                    <Icon size={17} className="shrink-0" />
                    <span className="min-w-0 truncate">{value}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Wrapper>
  );
}
