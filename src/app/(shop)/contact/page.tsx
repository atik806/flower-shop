import type { Metadata } from "next";
import { ChatIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import PageIntro from "@/components/page-intro";
import ContactForm from "./contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Call, WhatsApp or email Lumiere Flowers. Open 9 am to 10 pm every day. Studio in Banani, Dhaka.",
};

const channels = [
  { icon: PhoneIcon, label: "Call", value: "09612-345678" },
  { icon: ChatIcon, label: "WhatsApp", value: "+880 1700-000000" },
  { icon: MailIcon, label: "Email", value: "hello@lumiere.example" },
  { icon: PinIcon, label: "Studio", value: "Road 11, Banani, Dhaka (pick-up by appointment)" },
  { icon: ClockIcon, label: "Hours", value: "9 am – 10 pm, every day including Fridays" },
];

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="We're here to help">
        Questions about an order, a custom arrangement or corporate flowers? Talk to a real florist.
      </PageIntro>
      <div className="mx-auto grid max-w-[1100px] gap-12 px-5 py-16 md:grid-cols-[0.9fr_1.1fr]">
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
        <ContactForm />
      </div>
    </>
  );
}
