import type { Metadata } from "next";
import PageIntro from "@/components/page-intro";
import ContactChannels from "./contact-channels";
import ContactForm from "./contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Call, WhatsApp or email Lumiere Flowers. Open 9 am to 10 pm every day. Studio in Banani, Dhaka.",
};

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="We're here to help">
        Questions about an order, a custom arrangement or corporate flowers? Talk to a real florist.
      </PageIntro>
      <div className="mx-auto grid max-w-[1100px] gap-12 px-5 py-16 md:grid-cols-[0.9fr_1.1fr]">
        <ContactChannels />
        <ContactForm />
      </div>
    </>
  );
}
